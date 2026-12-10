"""Offline test of the sidebar-lead resolver, using real Firecrawl responses from 2026-10-04."""
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import facebook_groups as fb
from common import CsvStore

RESPONSES = {
    'site:facebook.com/groups "Indie Music Promotion"': [
        {"url": "https://www.facebook.com/groups/indiemusicpromotion/", "title": "Free Indie Music Promotion - Promote Yourself & Your Music - Facebook", "description": "Free Indie Music Promotion - Promote Yourself & Your Music."},
        {"url": "https://www.facebook.com/groups/hamradiomusic/posts/1670970146708204/", "title": "Indie music promotions and discussions group - Facebook", "description": "This group is for indie music promotion. Add more members to make our music heard!"},
        {"url": "https://www.facebook.com/groups/IndieMusicPromo/", "title": "Indie Music Promotion | Facebook", "description": "Indie Music Promotion · 3rd mixtape placement of the year! · The Flashback Show is streaming live now."},
    ],
    'site:facebook.com/groups "Share Your Rap & Hip Hop Music"': [
        {"url": "https://www.facebook.com/groups/rapperssharemusic/posts/27499212509769014/", "title": "Share Your Rap & Hip Hop Music | Get New Fans - Facebook", "description": "Share Your Rap & Hip Hop Music | Get New Fans. Byrdee Entertainment."},
        {"url": "https://www.facebook.com/groups/rapperssharemusic/", "title": "Share Your Rap & Hip Hop Music | Get New Fans | Facebook", "description": "Share Your Rap & Hip Hop Music | Get New Fans · THE INDIE HEAT HOUR WITH THE LEGENDARY DJ CHUCK PLATINUM ON CRATERUNNER RADIO IS LIVE 8-9 PM."},
    ],
}


class FakeFC:
    def search(self, query, limit=5):
        return RESPONSES.get(query, [])


class TestResolver(unittest.TestCase):
    def test_leads_become_groups_with_member_counts(self):
        with tempfile.TemporaryDirectory() as d:
            groups = CsvStore(Path(d) / "g.csv", fb.FIELDS, "group_key")
            leads = CsvStore(Path(d) / "l.csv", fb.LEAD_FIELDS, "lead_key")
            groups.upsert({"group_key": "IndieMusicPromo", "url": "u", "name": "", "status": "needs_name"})
            for lead in fb.parse_member_leads("Join · Indie Music Promotion. 55K members. Join · Share Your Rap & Hip Hop Music 12K members Join · Unknown Group Name. 3K members"):
                leads.upsert(lead)
            fb.resolve_leads(FakeFC(), groups, leads, limit=10)
            self.assertEqual(str(groups.rows["IndieMusicPromo"]["members"]), "55000")
            self.assertEqual(groups.rows["IndieMusicPromo"]["name"], "Indie Music Promotion")
            self.assertEqual(str(groups.rows["rapperssharemusic"]["members"]), "12000")
            self.assertEqual(groups.rows["IndieMusicPromo"]["status"], "home")
            self.assertNotIn("indiemusicpromotion", groups.rows)  # 'Free Indie ...' is a different group
            self.assertEqual(leads.rows["unknown group name"].get("resolved", ""), "")


if __name__ == "__main__":
    unittest.main()
