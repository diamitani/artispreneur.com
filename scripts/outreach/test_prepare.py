from datetime import date
import unittest
from prepare import LANES, plan

DAY = date(2026, 12, 1)

def fixture():
    return {'checked_on': DAY.isoformat(), 'lanes': {lane: {
        'provider_healthy': True, 'scope_approved': True, 'eligibility_checked': True,
        'copy_approved': True, 'stop_signal': 'clear', 'eligible_count': 200, 'review_cap': 150}
        for lane in LANES}, 'marketing_capacity': {'limit': 5000, 'used': 0, 'reserve': 0}}

class PrepareTest(unittest.TestCase):
    def test_default_held_unknown_not_zero(self):
        result = plan(DAY)
        self.assertEqual(result['mode'], 'prepare-only')
        self.assertTrue(all(x['state'] == 'held' and x['sent'] == 0 for x in result['lane_counts'].values()))
        self.assertIsNone(result['measurement']['first_saved_epks'])

    def test_stale_or_unconfirmed_inputs_hold(self):
        proof = fixture()
        proof['checked_on'] = '2026-11-30'
        self.assertTrue(all(x['review_count'] == 0 for x in plan(DAY, proof)['lane_counts'].values()))
        proof = fixture()
        proof['lanes']['social_replies']['scope_approved'] = 'true'
        proof['lanes']['public_replies']['stop_signal'] = 'rate limit'
        result = plan(DAY, proof)['lane_counts']
        self.assertEqual(result['social_replies']['review_count'], 0)
        self.assertEqual(result['public_replies']['review_count'], 0)

    def test_budget_protects_newsletter_and_never_sends(self):
        proof = fixture()
        proof['lanes']['newsletter']['eligible_count'] = 20
        result = plan(DAY, proof)['lane_counts']
        self.assertEqual(result['newsletter']['review_count'], 20)
        self.assertEqual(result['artist_email']['review_count'], 141)
        self.assertTrue(all(x['sent'] == 0 for x in result.values()))
        del proof['marketing_capacity']
        self.assertEqual(plan(DAY, proof)['lane_counts']['artist_email']['review_count'], 0)

    def test_exact_eligibility_and_cap(self):
        proof = fixture()
        proof['lanes']['social_replies'].update(eligible_count=5, review_cap=50)
        self.assertEqual(plan(DAY, proof)['lane_counts']['social_replies']['review_count'], 5)
        proof['lanes']['social_replies']['eligible_count'] = True
        self.assertEqual(plan(DAY, proof)['lane_counts']['social_replies']['review_count'], 0)

if __name__ == '__main__':
    unittest.main()
