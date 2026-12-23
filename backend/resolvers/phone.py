import asyncio
import re
from xml.etree.ElementTree import ParseError

import phonenumbers
from niquests.exceptions import RequestException
from phonenumbers import (
    PhoneNumber,
    PhoneNumberFormat,
    PhoneNumberType,
    geocoder,
    timezone,
)
from phonenumbers import carrier as phone_carrier
from robyn import status_codes
from robyn.logger import logger

from exceptions import HTTPException
from utils.carriers import get_carrier_name
from utils.number_prefix import get_number_block

LOCALE = "en"
NORTH_AMERICA_CALLING_CODE = 1
PREFIX_LOOKUP_TIMEOUT = 8

LINE_TYPES = {
    PhoneNumberType.FIXED_LINE: "landline",
    PhoneNumberType.MOBILE: "mobile",
    PhoneNumberType.FIXED_LINE_OR_MOBILE: "landline_or_mobile",
    PhoneNumberType.TOLL_FREE: "toll_free",
    PhoneNumberType.PREMIUM_RATE: "premium_rate",
    PhoneNumberType.SHARED_COST: "shared_cost",
    PhoneNumberType.VOIP: "voip",
    PhoneNumberType.PERSONAL_NUMBER: "personal",
    PhoneNumberType.PAGER: "pager",
    PhoneNumberType.UAN: "business",
    PhoneNumberType.VOICEMAIL: "voicemail",
}

GEOGRAPHIC_TYPES = {
    PhoneNumberType.FIXED_LINE,
    PhoneNumberType.MOBILE,
    PhoneNumberType.FIXED_LINE_OR_MOBILE,
}

# competitive carriers ("C") sell landline, VoIP, and mobile service, so their
# type says nothing about the line
BLOCK_LINE_TYPES = {"I": "landline", "W": "mobile"}


def parse_phone_number(query: str) -> PhoneNumber:
    try:
        number = phonenumbers.parse(query, "US")
    except phonenumbers.NumberParseException:
        number = None

    if number is None or not phonenumbers.is_valid_number(number):
        raise HTTPException(
            status_codes.HTTP_400_BAD_REQUEST, "Phone number is invalid"
        )

    return number


def _get_location(
    number: PhoneNumber, country: str | None, block: dict[str, str] | None
) -> dict | None:
    name = geocoder.description_for_number(number, LOCALE)
    latitude = longitude = None

    if block:
        # "San Francisco: Central DA" and "New York City Zone 01" -> the city
        city = re.sub(r"(:.*| Zone \d+)$", "", block.get("rc", ""))

        if city and "," not in name:
            name = ", ".join(filter(None, [city, block.get("region")]))

        if block.get("rc-lat") and block.get("rc-lon"):
            latitude = float(block["rc-lat"])
            longitude = float(block["rc-lon"])

    if not name or (name == country and latitude is None):
        return None

    return {"name": name, "latitude": latitude, "longitude": longitude}


def _get_carrier(number: PhoneNumber, block: dict[str, str] | None) -> dict | None:
    if block and block.get("company-name"):
        legal_name = " ".join(block["company-name"].split())

        return {"name": get_carrier_name(legal_name), "legal_name": legal_name}

    if name := phone_carrier.name_for_number(number, LOCALE):
        return {"name": name, "legal_name": None}

    return None


def _get_time_zones(number: PhoneNumber) -> list[str]:
    zones = timezone.time_zones_for_number(number)

    return [zone for zone in zones if zone != timezone.UNKNOWN_TIMEZONE]


def _get_network(block: dict[str, str] | None) -> dict | None:
    if not block:
        return None

    prefix = f"{block['npa']}-{block['nxx']}"
    if block["x"].isdigit():
        prefix = f"{prefix}-{block['x']}"

    return {
        "prefix": prefix,
        "rate_center": block.get("rc") or None,
        "ocn": block.get("ocn") or None,
        "lata": block.get("lata") or None,
        "switch": block.get("switch") or None,
        "switch_name": block.get("switchname") or None,
        "incumbent_carrier": block.get("ilec-name") or None,
        "effective_date": block.get("effdate") or None,
        "updated_at": block.get("udate") or None,
    }


async def get_phone_info(number: PhoneNumber):
    number_type = phonenumbers.number_type(number)
    is_geographic = number_type in GEOGRAPHIC_TYPES

    block = None
    is_partial = False

    if number.country_code == NORTH_AMERICA_CALLING_CODE and is_geographic:
        try:
            async with asyncio.timeout(PREFIX_LOOKUP_TIMEOUT):
                block = await get_number_block(
                    phonenumbers.national_significant_number(number)
                )
        except (TimeoutError, RequestException, ParseError):
            logger.error("Failed to fetch number prefix data")
            is_partial = True

    line_type = LINE_TYPES.get(number_type, "unknown")
    is_line_type_inferred = False

    if block and number_type == PhoneNumberType.FIXED_LINE_OR_MOBILE:
        inferred_type = BLOCK_LINE_TYPES.get(block.get("company-type", ""))
        if inferred_type:
            line_type = inferred_type
            is_line_type_inferred = True

    # toll-free and similar numbers are shared by every country in the region
    country = geocoder.country_name_for_number(number, LOCALE) or None
    e164 = phonenumbers.format_number(number, PhoneNumberFormat.E164)

    return {
        "q": e164,
        "data": {
            "international": phonenumbers.format_number(
                number, PhoneNumberFormat.INTERNATIONAL
            ),
            "national": phonenumbers.format_number(number, PhoneNumberFormat.NATIONAL),
            "e164": e164,
            "calling_code": f"+{number.country_code}",
            "country": country
            and {
                "name": country,
                "code": phonenumbers.region_code_for_number(number),
            },
            "line_type": line_type,
            "is_line_type_inferred": is_line_type_inferred,
            "carrier": _get_carrier(number, block),
            "location": _get_location(number, country, block)
            if is_geographic
            else None,
            "time_zones": _get_time_zones(number) if is_geographic else [],
            "network": _get_network(block),
            "is_partial": is_partial,
        },
    }
