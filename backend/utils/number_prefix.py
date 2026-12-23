from xml.etree import ElementTree

import niquests

from utils.cache import cache_route


@cache_route("number-prefix", ttl=60 * 60 * 24 * 7)  # 7d
async def get_prefix_blocks(prefix: str) -> list[dict[str, str]]:
    """Returns every number block assigned under a North American "NPA-NXX" prefix."""
    npa, nxx = prefix.split("-")

    res = await niquests.aget(
        "https://www.localcallingguide.com/xmlprefix.php",
        params={"npa": npa, "nxx": nxx},
        timeout=8,
    )
    res.raise_for_status()

    root = ElementTree.fromstring(res.content)

    return [
        {field.tag: (field.text or "").strip() for field in block}
        for block in root.iter("prefixdata")
    ]


async def get_number_block(national_number: str) -> dict[str, str] | None:
    """Returns the block that holds a 10-digit number, or None if it is unassigned.

    Carriers can hold single thousands-blocks, so the block that matches the
    seventh digit wins over block "A", which describes the whole prefix.
    """
    prefix = f"{national_number[:3]}-{national_number[3:6]}"
    blocks = {block.get("x"): block for block in await get_prefix_blocks(prefix)}

    return blocks.get(national_number[6]) or blocks.get("A")
