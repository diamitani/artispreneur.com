"""Run with:  cd lead-scrapers && python -m unittest discover tests -v
Fixtures are real Firecrawl responses from 2026-10-04 with email addresses replaced by example.com."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import facebook_groups as fb
import instagram_artists as ig
import soundcloud_artists as sc
from common import find_emails, parse_count
from taxonomy import classify_category, detect_location


class TestHelpers(unittest.TestCase):
    def test_parse_count(self):
        self.assertEqual(parse_count("2.2K"), 2200)
        self.assertEqual(parse_count("12K+"), 12000)
        self.assertEqual(parse_count("1,234"), 1234)
        self.assertEqual(parse_count("1.5M"), 1_500_000)
        self.assertIsNone(parse_count("lots"))

    def test_find_emails(self):
        self.assertEqual(find_emails("Booking: Foo.Bar@Gmail.com, or DM"), ["foo.bar@gmail.com"])
        self.assertEqual(find_emails("logo@2x.png"), [])

    def test_location(self):
        self.assertEqual(detect_location("Musicians Wanted Austin Rock and Metal"), "Austin, TX")
        self.assertEqual(detect_location("Oregon/Washington area"), "OR")
        self.assertEqual(detect_location("Bronx, NY Music"), "NY")
        self.assertEqual(detect_location("global dance community"), "")

    def test_category(self):
        self.assertEqual(classify_category("BEAT MAKERS & MUSIC PRODUCERS"), "Producers / Beatmakers")
        self.assertEqual(classify_category("Hip-hop Rnb Rap Trap Promo Group"), "Hip-Hop / R&B")
        self.assertEqual(classify_category("Paid Gigs for Musicians (Los Angeles)"), "Gigs / Booking")
        # the name beats a noisy description
        self.assertEqual(classify_category("Share Your Rap & Hip Hop Music", "hosted by DJ Chuck Platinum"), "Hip-Hop / R&B")
        self.assertEqual(classify_category("Indie Music Promotion", "3rd mixtape placement of the year"), "Promotion / Playlists")
        self.assertEqual(classify_category("The Beat Community", "music makers into music technology"), "Producers / Beatmakers")


class TestFacebook(unittest.TestCase):
    def test_home_page(self):
        row = fb.parse_group_result({
            "url": "https://www.facebook.com/groups/400321950021617/",
            "title": "Musicians NYC Collab | Facebook",
            "description": "We're here like everyone else, in search of musician-ship. lets help one another out.",
        })
        self.assertEqual(row["name"], "Musicians NYC Collab")
        self.assertEqual(row["group_key"], "400321950021617")
        self.assertEqual(row["status"], "home")
        self.assertEqual(row["location"], "New York, NY")

    def test_post_page_is_not_named_after_post(self):
        row = fb.parse_group_result({
            "url": "https://www.facebook.com/groups/indiemusicartists/posts/2109677562713362/",
            "title": "How to find like-minded artists for music collaboration? - Facebook",
            "description": "Let's dive into why you should collaborate",
        })
        self.assertEqual(row["group_key"], "indiemusicartists")
        self.assertEqual(row["name"], "")
        self.assertEqual(row["status"], "needs_name")
        self.assertEqual(row["url"], "https://www.facebook.com/groups/indiemusicartists/")

    def test_members_in_home_snippet(self):
        row = fb.parse_group_result({
            "url": "https://www.facebook.com/groups/abc123/", "title": "Texas Songwriters - Facebook",
            "description": "Private group · 4.5K members. A place for Texas songwriters.",
        })
        self.assertEqual(row["members"], 4500)
        self.assertEqual(row["privacy"], "Private")

    def test_ignores_non_groups(self):
        self.assertIsNone(fb.parse_group_result({"url": "https://www.facebook.com/mattheldmanmusic/posts/1", "title": "x"}))
        self.assertIsNone(fb.parse_group_result({"url": "https://www.facebook.com/groups/feed/", "title": "x"}))

    def test_sidebar_leads(self):
        desc = ("5K members. Join · INDEPENDENT ARTISTS. 12K members. Join · Indie Music Promotion. 55K members. "
                "Join · Free Indie Music Promotion - Pr... 54K members. Join")
        names = {lead["name"]: lead["members"] for lead in fb.parse_member_leads(desc)}
        self.assertEqual(names.get("INDEPENDENT ARTISTS"), 12000)
        self.assertEqual(names.get("Indie Music Promotion"), 55000)
        self.assertNotIn("Free Indie Music Promotion - Pr...", names)  # truncated names are skipped


class TestInstagram(unittest.TestCase):
    def test_profile_with_stats(self):
        row = ig.parse_profile({
            "url": "https://www.instagram.com/therealc_r/",
            "title": "C.R (@therealc_r) • Instagram photos and videos",
            "description": "8.2K+ followers · 1.8K+ following · 597 posts · @therealc_r: “Booking - dna4cr@example.com Artist/Producer/Actor New Single “Find My Way” Dropping 9/30",
        })
        self.assertEqual(row["handle"], "therealc_r")
        self.assertEqual(row["email"], "dna4cr@example.com")
        self.assertEqual(row["followers"], 8200)
        self.assertEqual(row["posts"], 597)
        self.assertEqual(row["dm_link"], "https://ig.me/m/therealc_r")
        self.assertEqual(row["is_artist_in_bio"], "yes")
        self.assertTrue(row["bio"].startswith("Booking"))

    def test_profile_with_location_in_title(self):
        row = ig.parse_profile({
            "url": "https://www.instagram.com/iamjtubbs/",
            "title": "J. Tubbs (@iamjtubbs) · IN, USA · Instagram photos and videos",
            "description": "20 hours ago · Artist • Producer • DJ | @ym3music. Booking: IAmJTubbs@example.com.",
        })
        self.assertEqual(row["location"], "IN, USA")
        self.assertEqual(row["email"], "iamjtubbs@example.com")

    def test_name_only_title_format(self):
        row = ig.parse_profile({
            "url": "https://www.instagram.com/monique_the_singer/",
            "title": "MoniQue_the_Singer - Instagram",
            "description": "R&B/Soul Artist Chicago. Booking:monique@example.com. monique_the_singer. Follow.",
        })
        self.assertEqual(row["handle"], "monique_the_singer")
        self.assertEqual(row["email"], "monique@example.com")

    def test_posts_and_reels_are_skipped(self):
        self.assertIsNone(ig.parse_profile({"url": "https://www.instagram.com/reel/DE88KtKhXol/", "title": "How do artists write booking emails? - Instagram", "description": ""}))
        self.assertIsNone(ig.parse_profile({"url": "https://www.instagram.com/p/Dd6trVRjFdz/", "title": "x - Instagram", "description": ""}))


class TestSoundCloud(unittest.TestCase):
    def test_search_result(self):
        row = sc.parse_search_result({
            "url": "https://soundcloud.com/skyline_3r", "title": "Skyliine - SoundCloud",
            "description": "Skyliine. opalocka. 417 Followers · 514 Following. Play All Follow. Independent Rapper ... Producer Beat Maker For Booking (Email) rey@example.com ...",
        })
        self.assertEqual(row["handle"], "skyline_3r")
        self.assertEqual(row["name"], "Skyliine")
        self.assertEqual(row["followers"], 417)
        self.assertEqual(row["email"], "rey@example.com")

    def test_stream_title_and_instagram(self):
        row = sc.parse_search_result({
            "url": "https://soundcloud.com/mossdaboss510",
            "title": "Stream MDB aka Big Kuzz music | Listen to songs, albums, playlists ...",
            "description": "INDEPENDENT ARTIST/PRODUCER FOR BOOKING EMAIL MOSS@EXAMPLE.COM INSTAGRAM MDB510 ...",
        })
        self.assertEqual(row["name"], "MDB aka Big Kuzz")
        self.assertEqual(row["instagram_handle"], "MDB510")
        self.assertEqual(row["dm_link"], "https://ig.me/m/MDB510")

    def test_non_profile_urls_skipped(self):
        self.assertIsNone(sc.parse_search_result({"url": "https://soundcloud.com/artist/sets/playlist", "title": "x", "description": ""}))
        self.assertIsNone(sc.parse_search_result({"url": "https://soundcloud.com/search/people", "title": "x", "description": ""}))

    def test_people_page(self):
        md = (
            '- [Visit Shortterms’s profile](https://soundcloud.com/shortterms "Visit Shortterms’s profile")\n\n'
            '## [Shortterms](https://soundcloud.com/shortterms "Visit Shortterms’s profile")\n\n\n'
            '### Indie Artist       Houston / United States\n\n'
            '  - [3,444 followers3,444 followers](https://soundcloud.com/shortterms/followers)\n\nFollow\n\n'
            '- [Visit SpacedOut Studios Entertainment’s profile](https://soundcloud.com/spacedoutstudios "x")\n\n'
            '## [SpacedOut Studios Entertainment](https://soundcloud.com/spacedoutstudios "x")   Verified\n\n'
            '### Indie Label - Publishing - Artist Development Network       Laurel Springs, NJ / United States\n\n'
            '  - [11,080 followers11K followers](https://soundcloud.com/spacedoutstudios/followers)\n'
            '- [Visit Tucson Indie Artist’s profile](https://soundcloud.com/tucson-indie-artist "x")\n\n'
            '## [Tucson Indie Artist](https://soundcloud.com/tucson-indie-artist "x")\n\n'
            '  - [5 followers5 followers](https://soundcloud.com/tucson-indie-artist/followers)\n'
        )
        rows = {r["handle"]: r for r in sc.parse_people_page(md)}
        self.assertEqual(len(rows), 3)
        self.assertEqual(rows["shortterms"]["followers"], 3444)
        self.assertEqual(rows["shortterms"]["location"], "Houston, United States")
        self.assertEqual(rows["shortterms"]["bio"], "Indie Artist")
        self.assertEqual(rows["spacedoutstudios"]["verified"], "yes")
        self.assertEqual(rows["spacedoutstudios"]["location"], "Laurel Springs, NJ, United States")
        self.assertEqual(rows["tucson-indie-artist"]["followers"], 5)


if __name__ == "__main__":
    unittest.main()
