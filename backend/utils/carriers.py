import re

# legal entities that hold number blocks, mapped to the brand customers know
CARRIER_BRANDS = {
    "NEW CINGULAR WIRELESS": "AT&T Mobility",
    "PACIFIC BELL": "AT&T",
    "SOUTHWESTERN BELL": "AT&T",
    "BELLSOUTH": "AT&T",
    "ILLINOIS BELL": "AT&T",
    "INDIANA BELL": "AT&T",
    "MICHIGAN BELL": "AT&T",
    "NEVADA BELL": "AT&T",
    "OHIO BELL": "AT&T",
    "WISCONSIN BELL": "AT&T",
    "CELLCO PARTNERSHIP": "Verizon Wireless",
    "VERIZON WIRELESS": "Verizon Wireless",
    "VERIZON": "Verizon",
    "MCIMETRO": "Verizon",
    "T-MOBILE": "T-Mobile",
    "OMNIPOINT": "T-Mobile",
    "METROPCS": "T-Mobile",
    "SPRINT SPECTRUM": "T-Mobile",
    "QWEST CORPORATION": "CenturyLink",
    "LEVEL 3": "Lumen",
    "CHARTER FIBERLINK": "Spectrum",
    "TIME WARNER CABLE": "Spectrum",
    "TWC IP": "Spectrum",
    "COMCAST": "Comcast",
    "BANDWIDTH.COM": "Bandwidth",
    "ONVOY": "Sinch",
    "BELL ONTARIO": "Bell Canada",
    "BELL QUEBEC": "Bell Canada",
}

ACRONYMS = {"AT&T", "IP", "LTE", "US", "USA"}
LOWERCASE_WORDS = {"and", "of", "the"}


def _format_word(word: str) -> str:
    if word in ACRONYMS or not re.search(r"[AEIOUY]", word):
        return word
    if word.lower() in LOWERCASE_WORDS:
        return word.lower()

    return word.capitalize()


def get_carrier_name(legal_name: str) -> str:
    name = " ".join(legal_name.upper().split())

    for prefix, brand in CARRIER_BRANDS.items():
        if name.startswith(prefix):
            return brand

    # "ACME INC D/B/A ACME WIRELESS - NY" -> "ACME WIRELESS"
    name = re.split(r"\bD/?B/?A\b", name)[-1].strip()
    name = re.sub(r"\s*-\s*[A-Z]{2}$", "", name)
    name = re.sub(r",?\s+(LLC|L\.L\.C\.|INC\.?|LP|L\.P\.|CORP\.?|LTD\.?)$", "", name)

    return " ".join(_format_word(word) for word in name.split())
