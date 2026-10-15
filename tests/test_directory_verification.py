import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch
import urllib.error

spec = importlib.util.spec_from_file_location('verifier', Path(__file__).resolve().parents[1] / 'scripts' / 'verify-directory.py')
v = importlib.util.module_from_spec(spec)
spec.loader.exec_module(v)

class VerificationTests(unittest.TestCase):
    def check(self, row, mx=(True, 'mx-ok'), url=(True, 'http-200')):
        with patch.object(v, 'check_mx', return_value=mx), patch.object(v, 'check_url_liveness', return_value=url):
            return v.verify_row(row)
    def test_dns_failure_is_not_bounce(self):
        for reason in ['mx-fail:Timeout', 'mx-fail:NXDOMAIN', 'no-mx', 'no-dnspython']:
            status, inc, _ = self.check({'contact_email':'artist@example.com'}, mx=(False, reason))
            self.assertEqual((status, inc), ('unchecked', 0))
    def test_website_failure_is_not_bounce(self):
        for reason in ['url-fail:URLError', 'http-403', 'http-405', 'http-429', 'http-503']:
            status, inc, _ = self.check({'url':'https://example.com'}, url=(False, reason))
            self.assertEqual((status, inc), ('unchecked', 0))
    def test_missing_page_is_invalid_not_valid_or_bounced(self):
        for reason in ['http-404','http-410','bad-url']:
            status, inc, _ = self.check({'url':'https://example.com'}, url=(False, reason))
            self.assertEqual((status, inc), ('invalid', 0))
    def test_malformed_email_remains_invalid_even_without_dns(self):
        self.assertEqual(self.check({'contact_email':'not an email','url':'https://example.com'},url=(False,'http-503'))[:2], ('invalid',0))
    def test_no_inputs_unchecked(self):
        self.assertEqual(self.check({})[:2], ('unchecked',0))
    def test_success_only_machine_valid(self):
        self.assertEqual(self.check({'contact_email':'artist@example.com','url':'https://example.com'})[:2], ('valid',0))
    def test_preserve_existing_bounce_without_new_increment(self):
        self.assertEqual(self.check({'verification_status':'bounced'})[:2], ('bounced',0))
    def test_http_404_not_alive(self):
        with patch.object(v.urllib.request,'urlopen',side_effect=urllib.error.HTTPError('https://example.com',404,'not found',{},None)):
            self.assertEqual(v.check_url_liveness('https://example.com'), (False,'http-404'))

if __name__ == '__main__':
    unittest.main()
