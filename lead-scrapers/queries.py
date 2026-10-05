"""Builds the search queries each scraper runs. Order is shuffled (fixed seed) so that a partial run
still covers many genres/places instead of finishing one corner first."""
import random
import zlib

from taxonomy import CITIES, COUNTRIES, GENRES, INTENTS, ROLES, STATES


def _shuffled(items):
    items = list(items)
    random.Random(7).shuffle(items)
    return items


def facebook_queries():
    qs = []
    for genre in GENRES:
        for intent in INTENTS[:6]:
            qs.append((f'site:facebook.com/groups -inurl:posts "{genre}" {intent} group', {"geo": ""}))
    for state in STATES:
        for role in ROLES[:6]:
            qs.append((f'site:facebook.com/groups -inurl:posts "{state}" {role} group musicians', {"geo": state}))
    for city in CITIES:
        qs.append((f'site:facebook.com/groups -inurl:posts "{city}" local musicians bands group', {"geo": city}))
        qs.append((f'site:facebook.com/groups -inurl:posts "{city}" music scene artists producers collab', {"geo": city}))
    for country in COUNTRIES:
        for role in ROLES[:3]:
            qs.append((f'site:facebook.com/groups -inurl:posts "{country}" {role} music group', {"geo": country}))
    return _shuffled(qs)


IG_ROLES = ["rapper", "singer", "producer", "songwriter", "DJ", "musician", "hip hop artist",
            "r&b artist", "indie artist", "recording artist", "music artist", "beatmaker", "band"]
IG_CONTACT = ["booking", "email", "business inquiries", "management", "features", "DM for"]


def instagram_queries():
    qs = []
    places = list(STATES) + list(CITIES) + COUNTRIES
    for place in places:
        for role in IG_ROLES:
            contact = IG_CONTACT[zlib.crc32(f"{place}|{role}".encode()) % len(IG_CONTACT)]  # stable across runs, so the cache keeps working
            qs.append((f'site:instagram.com "Instagram photos and videos" "{role}" "{contact}" "{place}" artist', {"geo": place}))
    return _shuffled(qs)


SC_ROLES = ["rapper", "producer", "singer", "songwriter", "dj", "indie artist", "artist", "beatmaker", "band", "vocalist"]


def soundcloud_search_queries():
    """Google-style searches that surface profiles with booking emails in their bio."""
    qs = []
    for place in list(STATES) + list(CITIES) + COUNTRIES:
        for role in SC_ROLES:
            qs.append((f'site:soundcloud.com "{role}" "booking" "email" "{place}"', {"geo": place}))
    return _shuffled(qs)


def soundcloud_people_urls():
    """SoundCloud's own people-search pages (scraped, ~10 profiles each, with follower counts)."""
    from urllib.parse import quote

    urls = []
    for place in list(CITIES) + list(STATES):
        for role in SC_ROLES:
            urls.append((f"https://soundcloud.com/search/people?q={quote(role)}&filter.place={quote(place.lower())}", {"geo": place, "term": role}))
    for role in SC_ROLES:
        urls.append((f"https://soundcloud.com/search/people?q={quote(role)}", {"geo": "", "term": role}))
    return _shuffled(urls)
