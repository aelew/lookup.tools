from unittest import IsolatedAsyncioTestCase
from unittest.mock import Mock, patch

from niquests.exceptions import Timeout
from robyn import status_codes

from exceptions import HTTPException
from utils.dns import CloudflareDNSResolver

AUTHORITY_SOA = {
    "name": "example.com.",
    "type": 6,
    "TTL": 60,
    "data": "ns.example.com. hostmaster.example.com. 1 3600 600 86400 60",
}


class CloudflareDNSResolverTests(IsolatedAsyncioTestCase):
    def setUp(self):
        self.fetch = self.enterContext(patch("utils.dns.niquests.aget"))
        self.response = Mock()
        self.fetch.return_value = self.response
        self.resolver = CloudflareDNSResolver()

    async def test_normalizes_answer_records(self):
        self.response.json.return_value = {
            "Status": 0,
            "Answer": [
                {"name": "example.com.", "type": 16, "TTL": 300, "data": '"test"'}
            ],
        }

        records = await self.resolver.resolve_record("example.com", "TXT")

        self.assertEqual(
            records,
            [
                {
                    "type": "TXT",
                    "name": "example.com.",
                    "data": "test",
                    "ttl": 300,
                    "attributes": {},
                }
            ],
        )

    async def test_combines_empty_answers_without_failing(self):
        self.response.json.return_value = {"Status": 0}

        self.assertEqual(await self.resolver.resolve_records("example.com"), {})

    async def test_empty_answer_excludes_authority_records(self):
        self.response.json.return_value = {"Status": 0, "Authority": [AUTHORITY_SOA]}

        self.assertEqual(await self.resolver.resolve_record("example.com", "TXT"), [])

    async def test_nonexistent_domain_returns_not_found(self):
        self.response.json.return_value = {"Status": 3, "Authority": [AUTHORITY_SOA]}

        with self.assertRaises(HTTPException) as error:
            await self.resolver.resolve_record("missing.example.com", "A")

        self.assertEqual(error.exception.status_code, status_codes.HTTP_404_NOT_FOUND)

    async def test_dns_failure_returns_bad_gateway(self):
        self.response.json.return_value = {"Status": 2, "Authority": [AUTHORITY_SOA]}

        with self.assertRaises(HTTPException) as error:
            await self.resolver.resolve_record("example.com", "A")

        self.assertEqual(error.exception.status_code, status_codes.HTTP_502_BAD_GATEWAY)

    async def test_upstream_timeout_returns_bad_gateway(self):
        self.fetch.side_effect = Timeout()

        with self.assertRaises(HTTPException) as error:
            await self.resolver.resolve_record("example.com", "A")

        self.assertEqual(error.exception.status_code, status_codes.HTTP_502_BAD_GATEWAY)
