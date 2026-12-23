import asyncio
import functools
import operator
from collections import defaultdict
from typing import TypedDict

import niquests
from niquests.exceptions import RequestException
from robyn import status_codes

from exceptions import HTTPException
from utils.net import is_cloudflare_ip

DNS_RECORD_TYPES_BY_DECIMAL = {
    1: "A",
    28: "AAAA",
    257: "CAA",
    5: "CNAME",
    48: "DNSKEY",
    43: "DS",
    15: "MX",
    35: "NAPTR",
    2: "NS",
    12: "PTR",
    6: "SOA",
    33: "SRV",
    16: "TXT",
}

DNS_RECORD_TYPES = tuple(DNS_RECORD_TYPES_BY_DECIMAL.values())
CLOUDFLARE_DOH_URL = "https://cloudflare-dns.com/dns-query"


async def query_dns_json(name: str, record_type: str, endpoint=CLOUDFLARE_DOH_URL):
    response = await niquests.aget(
        endpoint,
        params={"name": name, "type": record_type},
        headers={"Accept": "application/dns-json"},
        timeout=5,
    )
    response.raise_for_status()

    return response.json()


class DNSRecord(TypedDict):
    type: str
    ttl: int
    name: str
    data: str


class DNSResolver:
    def _soa_sort(self, record: DNSRecord):
        if "." not in record["name"]:
            return (0, record["name"])

        return (1, record["name"])

    async def resolve_record(self, _domain: str, _type: str) -> list[DNSRecord]:
        raise NotImplementedError

    async def resolve_records(self, domain: str) -> dict[str, list[DNSRecord]]:
        records = await asyncio.gather(
            *[self.resolve_record(domain, t) for t in DNS_RECORD_TYPES]
        )

        records = functools.reduce(operator.iconcat, records, [])

        result = defaultdict(list)
        for r in records:
            result[r["type"]].append(r)

        if "SOA" in result:
            result["SOA"].sort(key=self._soa_sort)

        return result


class CloudflareDNSResolver(DNSResolver):
    def _normalize_record(self, record: dict) -> DNSRecord:
        type = DNS_RECORD_TYPES_BY_DECIMAL.get(record["type"])
        data = record["data"]

        if type == "TXT":
            data_len = len(data)
            if data_len >= 2 and data[0] == '"' and data[data_len - 1] == '"':
                data = data[1 : data_len - 1]

        attributes = {}
        if type == "A" or type == "AAAA":
            attributes["cloudflare"] = is_cloudflare_ip(data)

        return {
            "type": type,
            "name": record["name"],
            "data": data,
            "ttl": record["TTL"],
            "attributes": attributes,
        }

    async def resolve_record(self, domain: str, record_type: str) -> list[DNSRecord]:
        try:
            data = await query_dns_json(domain, record_type)
        except RequestException as exc:
            raise HTTPException(
                status_codes.HTTP_502_BAD_GATEWAY, "DNS lookup failed"
            ) from exc

        status = data.get("Status")

        if status not in (0, 3) or data.get("TC"):
            raise HTTPException(status_codes.HTTP_502_BAD_GATEWAY, "DNS lookup failed")

        if status == 3:
            raise HTTPException(status_codes.HTTP_404_NOT_FOUND, "Domain not found")

        return [self._normalize_record(record) for record in data.get("Answer", [])]
