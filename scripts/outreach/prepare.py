"""Prepare a calendar and an internal review list. This module cannot send anything."""
from __future__ import annotations
import argparse
import calendar
from datetime import date, datetime
import json
from pathlib import Path
from zoneinfo import ZoneInfo

LANES = ('social_replies', 'public_replies', 'artist_email', 'newsletter')
TOPICS = ('EPK walkthrough', 'Music-business tip', 'Artist example (permission check)',
          'EPK walkthrough', 'Music-business tip', 'Music-business resource', 'EPK checklist')


def whole(value):
    return value if type(value) is int and value >= 0 else None


def plan(day, proof=None):
    proof = proof if isinstance(proof, dict) else {}
    current = proof.get('checked_on') == day.isoformat()
    days_in_month = calendar.monthrange(day.year, day.month)[1]
    gate = proof.get('lanes', {})
    gate = gate if isinstance(gate, dict) else {}
    lanes = {}
    for key in LANES:
        lane = gate.get(key, {})
        lane = lane if isinstance(lane, dict) else {}
        ready = current and all(lane.get(k) is True for k in (
            'provider_healthy', 'scope_approved', 'eligibility_checked', 'copy_approved'))
        status = lane.get('stop_signal')
        ready = ready and status == 'clear'
        eligible, cap = whole(lane.get('eligible_count')), whole(lane.get('review_cap'))
        ready = ready and eligible is not None and cap is not None
        lanes[key] = {'review_count': min(eligible, cap) if ready else 0,
                      'state': 'review-only' if ready else 'held', 'sent': 0}
    slots = proof.get('marketing_capacity', {})
    slots = slots if isinstance(slots, dict) else {}
    monthly, used, reserve = (whole(slots.get(k)) for k in ('limit', 'used', 'reserve'))
    projected_available = (max(0, monthly-used-reserve) if current and
                           all(v is not None for v in (monthly, used, reserve)) else None)
    email = lanes['artist_email']
    newsletter = lanes['newsletter']
    if projected_available is None:
        for lane in (email, newsletter):
            lane.update(state='held', review_count=0)
    else:
        remaining_days = days_in_month - day.day + 1
        daily = projected_available // remaining_days
        newsletter['review_count'] = min(newsletter['review_count'], daily)
        email['review_count'] = min(email['review_count'], daily - newsletter['review_count'])
        for lane in (email, newsletter):
            if not lane['review_count']:
                lane['state'] = 'held'
    return {'day': day.isoformat(), 'mode': 'prepare-only', 'asset_topic': TOPICS[day.weekday()],
            'newsletter_outline': ['Verified music-business headline', 'One useful resource', 'Free EPK CTA'],
            'lane_counts': lanes,
            'measurement': dict.fromkeys(('verified_posts', 'unique_clicks', 'signups',
                                         'first_saved_epks', 'positive_replies'), None)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--day', type=date.fromisoformat)
    parser.add_argument('--proof', type=Path, help='Optional private, local aggregate data. Never commit or use in this public workflow.')
    args = parser.parse_args()
    day = args.day or datetime.now(ZoneInfo('America/Chicago')).date()
    proof = json.loads(args.proof.read_text()) if args.proof else None
    print(json.dumps(plan(day, proof), indent=2))


if __name__ == '__main__':
    main()
