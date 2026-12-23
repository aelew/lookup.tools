from ipaddress import IPv4Address, IPv6Address

from robyn import status_codes

from exceptions import HTTPException
from utils.dns import query_dns_json


async def get_reverse_dns(address: IPv4Address | IPv6Address):
    name = address.reverse_pointer
    response = await query_dns_json(name, "PTR")
    status = response["Status"]

    if status not in (0, 3) or response.get("TC"):
        raise HTTPException(
            status_codes.HTTP_502_BAD_GATEWAY, "Reverse DNS lookup failed"
        )

    records = [
        {"hostname": record["data"].removesuffix("."), "ttl": record["TTL"]}
        for record in response.get("Answer", [])
        if record["type"] == 12
    ]

    return {"q": str(address), "data": {"name": name, "records": records}}
