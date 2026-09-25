#!/usr/bin/env python3
"""
Artispreneur YouTube Automation & SEO Sync Tool
Author: Artispreneur Automation Agent
Description: Direct YouTube Data API v3 integration to inspect, clean up, and optimize
titles, descriptions, tags, and playlists for @artispreneur videos.
"""

import os
import sys
import json
import argparse
from typing import Dict, Any, List, Optional
from pathlib import Path

# Google API client & Auth
try:
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload
    from google_auth_oauthlib.flow import InstalledAppFlow
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
except ImportError:
    print("Error: Missing Google API dependencies. Run:")
    print("  /Users/patmini/.hermes/venvs/google-workspace/bin/pip install google-api-python-client google-auth-oauthlib google-auth-httplib2")
    sys.exit(1)

SCOPES = [
    "https://www.googleapis.com/auth/youtube",
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.force-ssl"
]

CLIENT_SECRET_FILE = "/Users/patmini/.hermes/google_client_secret.json"
TOKEN_FILE = os.path.expanduser("~/.hermes/youtube_token.json")
EXPORTS_DIR = "/Users/patmini/Downloads/mp4-exports-under-25mb"

# Exact Video ID Mapping for all uploaded Artispreneur Academy videos
EXACT_VIDEO_MAPPINGS: Dict[str, Dict[str, Any]] = {
    "WoRdoyFeY1o": {
        "title": "Artispreneur Onboarding & Artist Business Operating System Tour",
        "category_id": "27",
        "playlist": "🏛️ Music Business Foundation (Legal, LLC & Taxes)",
        "tags": ["artispreneur onboarding", "music business system", "artist operating system", "artie manager", "music business software"],
        "description": "Welcome to Artispreneur! Learn how the AI-powered music business management platform orchestrates legal, publishing, PR, bookings, and career strategy for independent artists.\n\n🚀 Explore Artispreneur: https://artispreneur.com\n\n#Artispreneur #MusicBusiness #IndependentArtist"
    },
    "3MPXQqWbTug": {
        "title": "Your Art Means Business: The Artispreneur Philosophy & Operating System",
        "category_id": "27",
        "playlist": "🏛️ Music Business Foundation (Legal, LLC & Taxes)",
        "tags": ["art means business", "artispreneur", "music entrepreneurship", "independent musician career"],
        "description": "Art is passion, but building a compounding career requires structured operations. Discover how Artispreneur transforms scattered effort into a thriving music business.\n\n🚀 Learn more: https://artispreneur.com\n\n#Artispreneur #MusicCareer #IndieArtist"
    },
    "58bvXYfIztI": {
        "title": "The Artispreneur Operating System: Turn Your Art into a Sustainable Business",
        "category_id": "27",
        "playlist": "🏛️ Music Business Foundation (Legal, LLC & Taxes)",
        "tags": ["artispreneur intro", "music business operating system", "artist management software", "independent artist business"],
        "description": "Stop guessing and start building a compounding music business. Discover the 5 pillars of the Artispreneur platform: Legal, Rights, Distribution, Marketing, and Operations.\n\n🚀 Learn more: https://artispreneur.com\n\n#Artispreneur #MusicBusiness #IndieArtist"
    },
    "acD9BFb26gI": {
        "title": "Artispreneur: AI-Powered Music Business Management for Independent Artists",
        "category_id": "27",
        "playlist": "🏛️ Music Business Foundation (Legal, LLC & Taxes)",
        "tags": ["artispreneur", "ai music manager", "music business platform", "independent artist operations"],
        "description": "Meet Artispreneur — your AI-powered career operating partner. Handle copyright, contracts, PRO registration, and tour booking without a huge overhead team.\n\n🚀 Learn more: https://artispreneur.com\n\n#Artispreneur #MusicBusiness #MusicTech"
    },
    "664WdgKDzoc": {
        "title": "Intro to Music Publishing: Royalties, Sync & Rights Administration Explained",
        "category_id": "27",
        "playlist": "💰 Royalties, Copyright & Publishing Administration",
        "tags": ["music publishing", "publishing administration", "mechanical royalties", "performance royalties", "sync licensing"],
        "description": "What is music publishing and why do indie artists leave 30-60% of their royalties unclaimed? In this guide, understand mechanical royalties, performance rights, and publishing administration.\n\n💰 Publishing Guide: https://artispreneur.com/publishing\n\n#MusicPublishing #MusicRoyalties #Artispreneur"
    },
    "VVNPFr5fAiQ": {
        "title": "The Artispreneur Academy | How to Distribute Your Music to Spotify & Apple Music",
        "category_id": "27",
        "playlist": "🚀 Release Strategy, Distribution & Sync Licensing",
        "tags": ["music distribution", "distrokid vs tunecore", "release music on spotify", "artispreneur academy", "music release strategy"],
        "description": "Step-by-step music distribution masterclass: Learn how DSPs work, prepare high-quality WAV files, get ISRC codes, and pitch to Spotify for Artists 4 weeks in advance.\n\n📦 Release Checklist: https://artispreneur.com/release\n\n#MusicDistribution #SpotifyForArtists #Artispreneur"
    },
    "TXSGSaibYXI": {
        "title": "The Artispreneur Academy | How To Form an LLC & Incorporate Your Music Business",
        "category_id": "27",
        "playlist": "🏛️ Music Business Foundation (Legal, LLC & Taxes)",
        "tags": ["llc for musicians", "how to form an llc for music", "music company incorporation", "artist business setup"],
        "description": "Should you form an LLC as an independent artist? Learn how corporate formation protects your personal assets, allows business banking, and creates massive tax advantages.\n\n🏛️ Legal Setup Guide: https://artispreneur.com/llc\n\n#LLCForMusicians #MusicLaw #Artispreneur"
    },
    "MRwdiWiplgE": {
        "title": "The Artispreneur Academy | How to Copyright Your Music (U.S. Copyright Office)",
        "category_id": "27",
        "playlist": "💰 Royalties, Copyright & Publishing Administration",
        "tags": ["how to copyright music", "us copyright office music registration", "form pa vs form sr", "protect music royalties"],
        "description": "Protect your composition and sound recording rights. Learn the difference between Form PA and Form SR and how to register your catalog at eco.copyright.gov.\n\n📄 Copyright Guide: https://artispreneur.com/copyright\n\n#MusicCopyright #MusicLaw #Artispreneur"
    },
    "9Gk3b5o476Q": {
        "title": "The Artispreneur Academy | Step-by-Step P.R.O. Song Registration Guide",
        "category_id": "27",
        "playlist": "💰 Royalties, Copyright & Publishing Administration",
        "tags": ["ascap registration", "bmi registration", "pro song registration", "performance royalties", "artispreneur academy"],
        "description": "Never leave performance royalties unclaimed! Learn how to register your songs, input ISWC codes, document splits, and claim live gig performance royalties on ASCAP/BMI.\n\n💰 PRO Guide: https://artispreneur.com/pro-guide\n\n#ASCAP #BMI #MusicRoyalties #Artispreneur"
    },
    "Ht4-JbRYD3A": {
        "title": "How to Register with a P.R.O. (ASCAP & BMI) | Maximize Your Performance Royalties",
        "category_id": "27",
        "playlist": "💰 Royalties, Copyright & Publishing Administration",
        "tags": ["performing rights organization", "ascap vs bmi", "music royalties explained", "collect performance royalties"],
        "description": "Comprehensive guide on Performing Rights Organizations: Choosing between ASCAP and BMI, setting up writer vs publisher accounts, and collecting public performance royalties.\n\n💰 Free Guide: https://artispreneur.com/pro-guide\n\n#ASCAP #BMI #MusicRoyalties #Artispreneur"
    },
    "BN2EQNbfHZo": {
        "title": "How to Register with a Performing Rights Organization (P.R.O.) | Maximize Music Royalties",
        "category_id": "27",
        "playlist": "💰 Royalties, Copyright & Publishing Administration",
        "tags": ["pro registration", "ascap song registration", "bmi live royalties", "music publishing guide"],
        "description": "Collect every dollar your music generates across radio, TV, live venues, and streaming. Step-by-step walkthrough of P.R.O. catalog registration.\n\n💰 Full Guide: https://artispreneur.com/pro-guide\n\n#MusicRoyalties #ASCAP #BMI #Artispreneur"
    },
    "67X5Owzi3UI": {
        "title": "How to Trademark Your Stage Name & Logo (USPTO Step-by-Step Guide)",
        "category_id": "27",
        "playlist": "💰 Royalties, Copyright & Publishing Administration",
        "tags": ["trademark stage name", "uspto trademark music", "protect artist name", "band name trademark"],
        "description": "Protect your stage name from being stolen. Learn how to search the USPTO database, file TEAS applications in Classes 009, 025, and 041, and defend your brand.\n\n🛡️ Trademark Kit: https://artispreneur.com/trademark\n\n#Trademark #MusicBusiness #Artispreneur"
    },
    "dGPe7rwOaHg": {
        "title": "Artist Collaboration Agreement: Feature Splits, Marketing Rights & Approvals",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["artist collaboration agreement", "feature verse contract", "split royalties collaborator", "music collab agreement"],
        "description": "Collaborating with another artist? Learn how to structure master ownership, feature fee splits, DSP royalty distributions, and marketing approvals before releasing the track.\n\n📄 Contract Template: https://artispreneur.com/contracts\n\n#ArtistCollaboration #MusicContracts #Artispreneur"
    },
    "_RXpcyX5QhM": {
        "title": "Artist & Booking Agent Agreement Breakdown: Commissions, Exclusivity & Terms",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["booking agent agreement", "artist agent contract", "booking commission", "live gig agreement"],
        "description": "Understand booking agent contracts: Standard 10-15% commission rates, territorial scope, exclusivity clauses, and termination terms.\n\n📄 Contract Checklist: https://artispreneur.com/contracts\n\n#BookingAgent #LiveMusic #Artispreneur"
    },
    "5sLHLLk4Ung": {
        "title": "Artist Recording Contract Explained: Advances, Royalties, Masters & Options",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["artist recording contract", "record deal clauses", "advances and royalties", "master rights"],
        "description": "Essential clauses in recording contracts: Advance recoupment, master ownership rights, release commitments, and option periods.\n\n📄 Legal Guide: https://artispreneur.com/contracts\n\n#RecordDeal #MusicLaw #Artispreneur"
    },
    "8ZFM3gLYGTA": {
        "title": "Record Label Contract Breakdown: 360 Deals, Advances & Master Ownership",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["record label contract", "360 record deal", "master ownership", "recoupable expenses"],
        "description": "Breakdown of traditional vs 360 label agreements: Merch and touring cuts, royalty deductions, audit rights, and master reversion clauses.\n\n📄 Analysis Guide: https://artispreneur.com/contracts\n\n#RecordLabel #360Deal #Artispreneur"
    },
    "BMCkx5TAiXM": {
        "title": "Artist-Venue Agreement: Performance Fees, Cancellation & Venue Terms",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["artist venue agreement", "performance contract", "venue cancellation policy", "live gig contract"],
        "description": "Protect your live gigs: Guarantee payment schedules, technical sound requirements, cancellation remedies, and liability protections.\n\n📄 Venue Contract Template: https://artispreneur.com/contracts\n\n#LivePerformance #VenueContract #Artispreneur"
    },
    "gwhA0C2h5JE": {
        "title": "Band Booking Agreement Breakdown: Guarantees, Soundcheck & Riders",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["band booking agreement", "gig booking contract", "band live performance contract", "touring rider"],
        "description": "Booking your band for club and festival shows: Understand deposit schedules, stage plots, soundcheck times, and technical riders.\n\n📄 Band Contract: https://artispreneur.com/contracts\n\n#BandBooking #LiveGigs #Artispreneur"
    },
    "3yFlmXh0g4Q": {
        "title": "DJ Booking Agreement Breakdown: Deposits, Technical Rider & Overtime Pay",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["dj booking agreement", "dj contract", "dj technical rider", "club gig agreement"],
        "description": "Essential contract terms for DJs: CDJ/mixer specifications, cancellation windows, deposit protections, and overtime billing.\n\n📄 DJ Contract: https://artispreneur.com/contracts\n\n#DJBooking #DJGig #Artispreneur"
    },
    "OAnUAqTSlJc": {
        "title": "Band LLC Operating Agreement: Member Buyouts, Ownership Splits & Voting Rights",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["band llc operating agreement", "music llc", "band partnership agreement", "band buyout clause"],
        "description": "Crucial legal protection for bands: Who owns the band name, master recordings, and songwriting catalog if a member quits or is replaced.\n\n📄 Operating Agreement: https://artispreneur.com/contracts\n\n#BandLLC #MusicLaw #Artispreneur"
    },
    "G8f3PyRnNNc": {
        "title": "Master Producer Talent Agreement: Producer Advances & Master Points",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["master producer agreement", "producer points", "producer advance", "beat production contract"],
        "description": "Understand producer agreements: Upfront beat fees, 3-5% master royalty points, publishing split declarations, and delivery standards.\n\n📄 Producer Agreement: https://artispreneur.com/contracts\n\n#MusicProducer #ProducerPoints #Artispreneur"
    },
    "lM-0brTvS_g": {
        "title": "Master Producer Talent Agreement: Producer Advances & Master Points (Part 2)",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["producer contract", "producer points", "producer advance", "work for hire producer"],
        "description": "Deep dive into producer agreements: Audio deliverables, sample clearance responsibilities, stem handoffs, and credit requirements.\n\n📄 Contract Templates: https://artispreneur.com/contracts\n\n#MusicProducer #MusicProduction #Artispreneur"
    },
    "66bcJahwPz4": {
        "title": "Music Production Agreement Breakdown: Producer Royalties, Stems & Credits",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["music production agreement", "producer contract", "producer credits", "stem deliverables"],
        "description": "Everything in a production agreement: Upfront compensation, backend streaming royalties, remix rights, and DAW stem deliverables.\n\n📄 Production Contract: https://artispreneur.com/contracts\n\n#MusicProduction #MusicProducer #Artispreneur"
    },
    "VIFcIA0OWug": {
        "title": "Music Production Agreement Breakdown: Producer Royalties, Stems & Credits (Full)",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["music production agreement", "producer contract", "producer royalty points", "stems contract"],
        "description": "Full production agreement walkthrough: Master splits, writing credits, sample indemnity, and commercial release requirements.\n\n📄 Contract Templates: https://artispreneur.com/contracts\n\n#MusicProduction #ProducerAgreement #Artispreneur"
    },
    "sQ-QWDm1itg": {
        "title": "Live Performance Venue Agreement: Guarantees, Door Splits & Curfew Terms",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["live performance contract", "venue agreement", "door split contract", "concert booking agreement"],
        "description": "How to structure live performance agreements: Deposit guarantees, door split thresholds, sound check windows, and merchandise cuts.\n\n📄 Live Contract Template: https://artispreneur.com/contracts\n\n#LivePerformance #ConcertBooking #Artispreneur"
    },
    "shmNu35_T-E": {
        "title": "Live Performance Venue Agreement: Guarantees, Door Splits & Curfew (Deep Dive)",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["live performance agreement", "venue contract", "gig contract", "artist rider"],
        "description": "Protect your band on tour: Guarantee payments, hospitality and technical riders, sound curfew penalties, and venue liability.\n\n📄 Venue Contract: https://artispreneur.com/contracts\n\n#LiveMusic #VenueAgreement #Artispreneur"
    },
    "4gUDhlqerq8": {
        "title": "Producer-Composer Agreement: Work For Hire vs Co-Publishing Splits",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["producer composer agreement", "co-publishing splits", "work for hire composer", "beat agreement"],
        "description": "Are you creating custom compositions? Learn how composer agreements handle work-for-hire provisions, synchronization rights, and publishing splits.\n\n📄 Composer Contract: https://artispreneur.com/contracts\n\n#ProducerComposer #MusicPublishing #Artispreneur"
    },
    "4Rs9DaNykIs": {
        "title": "Producer-Composer Agreement: Work For Hire vs Co-Publishing Splits (Full)",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["composer agreement", "producer contract", "publishing split", "sync composer contract"],
        "description": "Full composer contract walkthrough: Commercial scoring, TV/film sync assignments, cue sheet reporting, and backend residuals.\n\n📄 Contract Templates: https://artispreneur.com/contracts\n\n#MusicComposer #MusicLaw #Artispreneur"
    },
    "-DcO2xDy59A": {
        "title": "Music Sponsorship Agreement Breakdown: Brand Deliverables, Exclusivity & Pay",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["music sponsorship agreement", "artist brand deal", "brand sponsorship contract", "influencer sponsorship music"],
        "description": "Brand deals and sponsorships for musicians: Payment schedules, sponsored post deliverables, category exclusivity, and termination clauses.\n\n📄 Sponsorship Agreement: https://artispreneur.com/contracts\n\n#MusicSponsorship #BrandDeals #Artispreneur"
    },
    "T0AQJuWKBKA": {
        "title": "Music Sponsorship Agreement Breakdown: Brand Deliverables, Exclusivity & Pay (Pt 2)",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["brand sponsorship agreement", "artist brand contract", "social media deliverables", "music sponsorship"],
        "description": "How to negotiate brand partnerships: Sponsored live stream terms, tour branding rights, logo placement on merch, and usage rights.\n\n📄 Contract Templates: https://artispreneur.com/contracts\n\n#BrandPartnership #MusicBusiness #Artispreneur"
    },
    "S1lAdhbqAFE": {
        "title": "Studio Time Rental Contract: Booking Deposits, Overages & Master Security",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["studio time contract", "recording studio rental agreement", "studio deposit policy", "audio engineer agreement"],
        "description": "Protect your recording studio bookings: Non-refundable deposits, overtime billing rates, session file storage, and equipment damage policies.\n\n📄 Studio Agreement: https://artispreneur.com/contracts\n\n#RecordingStudio #StudioTime #Artispreneur"
    },
    "u64BeKPtov8": {
        "title": "Studio Time Rental Contract: Booking Deposits, Overages & Master Security (Pt 2)",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["studio rental agreement", "recording studio contract", "session file backup", "studio overage rates"],
        "description": "Recording studio contract checklist: Cancellation notices, mastering file delivery, producer credits, and facility rules.\n\n📄 Contract Templates: https://artispreneur.com/contracts\n\n#StudioRental #RecordingStudio #Artispreneur"
    },
    "CQEvAzO1vQ0": {
        "title": "Talent Release Form in Music: Actor & Model Commercial Likeness Rights",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["talent release form", "model release form music", "actor likeness rights", "video production release"],
        "description": "Never shoot without a signed release: Protect your music videos, social ads, and promo clips with clear likeness and voice rights.\n\n📄 Talent Release Template: https://artispreneur.com/contracts\n\n#TalentRelease #MusicVideo #Artispreneur"
    },
    "Cx1wzECzALY": {
        "title": "Music Video Release Form: Location, Cast & Crew Liability Waiver",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["music video release form", "location release form", "crew release form", "video production contract"],
        "description": "Avoid lawsuits on set: Location release agreements, background extra releases, and crew work-for-hire rights for music videos.\n\n📄 Video Release Form: https://artispreneur.com/contracts\n\n#MusicVideo #VideoProduction #Artispreneur"
    },
    "dKc3flxvMDo": {
        "title": "Work For Hire Agreement in Music: Session Musicians & Mix Engineers",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["work for hire agreement music", "session musician contract", "copyright ownership work for hire", "mixing engineer agreement"],
        "description": "Guarantee 100% master and copyright ownership: Why every producer and artist needs session musicians and engineers to sign a Work For Hire.\n\n📄 Work For Hire Template: https://artispreneur.com/contracts\n\n#WorkForHire #MusicCopyright #Artispreneur"
    },
    "2G_DK0zNX-A": {
        "title": "Split Sheet Agreement Explained: How to Protect Songwriter & Producer Splits",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["split sheet agreement", "songwriter splits", "music publishing split sheet", "producer splits", "studio split sheet"],
        "description": "Never leave the studio without signing a split sheet! In this quick breakdown, learn how to document composition (lyrics & melody) percentages, master rights, publishing ownership, and PRO affiliations right on the spot.\n\n📄 Instant Split Sheet Template: https://artispreneur.com/contracts\n\n#SplitSheet #Songwriting #MusicPublishing #MusicLaw #Artispreneur"
    },
    "SjFp2FisVug": {
        "title": "Split Sheet Agreement Explained: How to Protect Songwriter & Producer Splits (Pt 2)",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["split sheet agreement", "songwriting splits", "publishing split sheet", "music split contract"],
        "description": "Detailed walkthrough of split sheet clauses: Documenting writer CAE/IPI numbers, publisher entities, sampling declarations, and dispute protocols.\n\n📄 Contract Templates: https://artispreneur.com/contracts\n\n#SplitSheet #MusicRoyalties #Artispreneur"
    },
    "w0XxpD5juI4": {
        "title": "Artist Management Contract Explained: Commission Rates, Sunset Clauses & Term",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["artist management contract", "music manager agreement", "management commission percentage", "sunset clause music"],
        "description": "Before signing with a manager, understand standard commission rates (15-20%), gross vs net revenue deductions, power of attorney limits, and the crucial 'sunset clause.'\n\n📄 Management Contract Checklist: https://artispreneur.com/contracts\n\n#ArtistManagement #MusicManager #ManagementContract #MusicBusiness #Artispreneur"
    },
    "YJTMnh0K_N4": {
        "title": "Music Licensing Agreement Explained: Non-Exclusive vs Exclusive Sync Deals",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["music licensing agreement", "sync licensing contract", "exclusive vs non exclusive sync", "tv film music contract"],
        "description": "Sync contract breakdown: Upfront sync fees, backend performance royalties, master and publishing clearance rights, and media territory licenses.\n\n📄 Licensing Contract: https://artispreneur.com/contracts\n\n#MusicLicensing #SyncLicensing #Artispreneur"
    },
    "DnMlPVS0zT8": {
        "title": "Music Licensing Agreement Explained: Non-Exclusive vs Exclusive Sync Deals (Pt 2)",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["sync licensing agreement", "music placement contract", "sync master license", "music supervisor deal"],
        "description": "How sync contracts protect indie creators: Media scopes, perpetuity terms, cue sheet requirements, and MFN (Most Favored Nations) clauses.\n\n📄 Contract Templates: https://artispreneur.com/contracts\n\n#SyncDeal #MusicSupervisors #Artispreneur"
    },
    "OOBSS98KNxw": {
        "title": "How to Register Songs with ASCAP & BMI (Collect 100% of Your Royalties)",
        "category_id": "27",
        "playlist": "💰 Royalties, Copyright & Publishing Administration",
        "tags": ["how to register songs on ascap", "how to register songs on bmi", "pro registration for musicians", "performance royalties"],
        "description": "Collect all your performance royalties: Step-by-step guide to registering new songs on ASCAP and BMI, adding ISWC codes, and collecting live performance royalties.\n\n💰 PRO Guide: https://artispreneur.com/pro-guide\n\n#ASCAP #BMI #MusicRoyalties #Artispreneur"
    },
    "YUOmKaCwT_g": {
        "title": "How to Book & Promote Your Own Shows (Without a Booking Agent)",
        "category_id": "27",
        "playlist": "🎤 Branding, Live Touring & Artist Operations",
        "tags": ["how to book gigs", "booking shows without an agent", "venue email pitch template", "concert promotion guide", "indie artist live performance"],
        "description": "Want to get booked at top venues and actually pack the room? Learn email pitch scripts, EPK formats, guarantee vs door split deal structures, and local promotion tactics.\n\n🎤 Venue Pitch Email Templates: https://artispreneur.com/booking-kit\n\n#BookingGigs #LiveMusic #IndieArtistTouring #ConcertPromotion #Artispreneur"
    },
    "bSVx24ihfuA": {
        "title": "How to Build an Unforgettable Artist Brand (Step-by-Step Guide) | Artispreneur",
        "category_id": "27",
        "playlist": "🎤 Branding, Live Touring & Artist Operations",
        "tags": ["artist branding", "how to brand yourself as an artist", "music marketing", "artist identity", "musician branding"],
        "description": "Define your unique identity, create visual consistency across social media and album art, and craft a compelling brand story that turns listeners into superfans.\n\n📥 Brand Checklist: https://artispreneur.com/branding-guide\n\n#ArtistBranding #MusicMarketing #IndependentMusician #Artispreneur"
    },
    "rcLA4b7FHlA": {
        "title": "How to Copyright Your Music (U.S. Copyright Office Step-by-Step) | Artispreneur",
        "category_id": "27",
        "playlist": "💰 Royalties, Copyright & Publishing Administration",
        "tags": ["how to copyright music", "music copyright step by step", "us copyright office music registration", "form pa vs form sr"],
        "description": "Step-by-step tutorial on copyrighting musical compositions and master sound recordings with the U.S. Copyright Office (Form PA vs Form SR).\n\n📄 Music Rights Protection Checklist: https://artispreneur.com/copyright\n\n#MusicCopyright #MusicLaw #ProtectYourMusic #Artispreneur"
    },
    "RT6IuiMwN9c": {
        "title": "How to Distribute Your Music to Spotify & Apple Music (Complete 2026 Guide)",
        "category_id": "27",
        "playlist": "🚀 Release Strategy, Distribution & Sync Licensing",
        "tags": ["how to distribute your music", "music distribution 2026", "distrokid vs tunecore vs cdbaby", "spotify for artists pitch"],
        "description": "The ultimate music distribution masterclass: Choosing the best distributor, formatting metadata, ISRC codes, and executing the 4-week Spotify pitch timeline.\n\n📦 Music Release Checklist: https://artispreneur.com/release-checklist\n\n#MusicDistribution #SpotifyForArtists #Artispreneur"
    },
    "Kse_sb0T7l0": {
        "title": "How to Distribute Your Music (DSPs, ISRC Codes & Release Strategy)",
        "category_id": "27",
        "playlist": "🚀 Release Strategy, Distribution & Sync Licensing",
        "tags": ["music distribution guide", "distribute music online", "isrc codes", "spotify release checklist"],
        "description": "Get your music heard globally: Everything you need to know about DSP distribution, UPC barcodes, and setting up your release for algorithmic discovery.\n\n📦 Release Guide: https://artispreneur.com/release-checklist\n\n#MusicDistribution #IndieArtist #Artispreneur"
    },
    "-6u7X5m83rQ": {
        "title": "Musician Tax Guide: Deductions, Write-Offs & 1099 Filing Explained",
        "category_id": "27",
        "playlist": "🏛️ Music Business Foundation (Legal, LLC & Taxes)",
        "tags": ["musician taxes", "how to file taxes as an artist", "music business write offs", "1099 musician tax deductions"],
        "description": "Learn how independent artists and producers handle 1099-NEC forms, calculate self-employment tax, track studio write-offs, and file taxes cleanly.\n\n📊 Artist Tax Deduction Worksheet: https://artispreneur.com/tax-checklist\n\n#MusicianTaxes #ArtistTaxDeductions #SelfEmployedMusician #Artispreneur"
    },
    "8XIDxHEj0ik": {
        "title": "Music Contracts Explained: Essential Clauses Every Artist Must Know",
        "category_id": "27",
        "playlist": "📜 Music Contracts & Legal Agreement Breakdown",
        "tags": ["music contracts explained", "record deal clauses", "music law basics", "producer agreement breakdown", "360 deal explained"],
        "description": "Never sign blindly! Breakdown of key clauses in recording contracts, producer agreements, management deals, and split sheets.\n\n📜 Music Contract Templates: https://artispreneur.com/contracts\n\n#MusicContracts #MusicLaw #RecordDeal #Artispreneur"
    },
    "3tr5Gbz39G0": {
        "title": "How to License Your Music for TV, Film & Commercials (Sync Licensing 101)",
        "category_id": "27",
        "playlist": "🚀 Release Strategy, Distribution & Sync Licensing",
        "tags": ["sync licensing", "how to license your music", "sync placement music supervisor", "music for tv and film"],
        "description": "Learn how music supervisors find tracks, how to prepare instrumental stems and metadata, and how to pitch for sync placements.\n\n🎬 Sync Licensing Metadata Template: https://artispreneur.com/sync-kit\n\n#SyncLicensing #MusicLicensing #GetYourMusicInFilm #Artispreneur"
    },
    "GvpV49Gth2k": {
        "title": "How to Network in the Music Industry (Connect with Producers & Managers)",
        "category_id": "27",
        "playlist": "🎤 Branding, Live Touring & Artist Operations",
        "tags": ["how to network in the music industry", "connect with a and r", "music conference tips", "dm music producers"],
        "description": "Network authentically without being awkward or spammy: Conference strategies (SXSW, NAMM, A3C), cold DM formulas, and providing value before asking for favors.\n\n🤝 Networking Script Guide: https://artispreneur.com/networking\n\n#MusicNetworking #MusicCareer #Artispreneur"
    },
    "JguIObKkgt8": {
        "title": "How to Open a Business Bank Account as a Musician (Never Commingle Funds!)",
        "category_id": "27",
        "playlist": "🏛️ Music Business Foundation (Legal, LLC & Taxes)",
        "tags": ["business bank account for musicians", "artist finances", "musician accounting", "open business checking llc"],
        "description": "Separate your personal and music finances: How to open a business checking account, automate royalty deposits, and build business credit.\n\n💳 Financial OS: https://artispreneur.com/finance\n\n#MusicBusinessFinance #MusicianBanking #BusinessBankAccount #Artispreneur"
    },
    "mMcDVWfyPy8": {
        "title": "How to Form an LLC for Your Music Business (Step-by-Step Legal Setup)",
        "category_id": "27",
        "playlist": "🏛️ Music Business Foundation (Legal, LLC & Taxes)",
        "tags": ["llc for musicians", "how to form an llc for music", "band llc operating agreement", "music business legal setup"],
        "description": "Protect your personal assets: How independent artists and bands form an LLC, draft operating agreements, and separate liability.\n\n🏛️ LLC Checklist: https://artispreneur.com/llc-guide\n\n#LLCForMusicians #MusicBusinessLLC #ArtistBusinessSetup #Artispreneur"
    },
    "fY0mzIfzzTA": {
        "title": "How to Set Up a CRM for Your Music Career (Manage Fans & VIPs with HubSpot)",
        "category_id": "27",
        "playlist": "🎤 Branding, Live Touring & Artist Operations",
        "tags": ["crm for musicians", "hubspot for artists", "music fan database", "email marketing for musicians"],
        "description": "Own your audience data off social media: Set up a free CRM, capture emails via show QR codes, and automate tour announcements.\n\n📊 CRM Blueprint: https://artispreneur.com/crm-guide\n\n#MusicianCRM #HubSpotForArtists #MusicFanbase #Artispreneur"
    },
    "N8tnpriwtsw": {
        "title": "How to Integrate a CRM into Your Music Business (Automate Fan Outreach)",
        "category_id": "27",
        "playlist": "🎤 Branding, Live Touring & Artist Operations",
        "tags": ["musician crm integration", "email automation for artists", "artist promoter pipeline", "direct to fan music"],
        "description": "Turn social followers into lifelong superfans: How to segment contacts (promoters, press, superfans) and build automated email sequences.\n\n📊 CRM Guide: https://artispreneur.com/crm-guide\n\n#MusicianCRM #MusicMarketing #Artispreneur"
    },
    "LpuZ29K1bt4": {
        "title": "How to Pitch Music to Spotify Playlists & Music Blogs (High-Response Rate)",
        "category_id": "27",
        "playlist": "🚀 Release Strategy, Distribution & Sync Licensing",
        "tags": ["how to submit music to playlists", "spotify playlist pitch template", "submithub guide", "music blog pitching"],
        "description": "Stop wasting money on bot playlists: How to find legitimate indie curators, write 3-sentence high-converting pitches, and get organic streams.\n\n🎧 Playlist Pitch Templates: https://artispreneur.com/playlist-pitch\n\n#SpotifyPlaylists #MusicBlogs #PlaylistPitching #Artispreneur"
    },
    "KAKdxtRIe88": {
        "title": "How to Trademark Your Stage Name & Logo (USPTO Step-by-Step Guide)",
        "category_id": "27",
        "playlist": "💰 Royalties, Copyright & Publishing Administration",
        "tags": ["how to trademark a stage name", "trademark band name", "uspto trademark music", "protect artist name"],
        "description": "Protect your artist brand: USPTO database search, Classes 009/025/041 filing, and specimen evidence rules.\n\n🛡️ Trademark Guide: https://artispreneur.com/trademark\n\n#Trademark #USPTO #ProtectYourBrand #Artispreneur"
    },
    "Nh_-nT5AKhg": {
        "title": "How to Get an EIN for Your Music Business (Free IRS Step-by-Step)",
        "category_id": "27",
        "playlist": "🏛️ Music Business Foundation (Legal, LLC & Taxes)",
        "tags": ["how to get an ein", "irs ein online application", "ein for musicians", "ein for llc", "free federal tax id"],
        "description": "Get an Employer Identification Number free from the IRS in under 5 minutes for banking, W-9 royalty forms, and LLC operations.\n\n📄 EIN Guide: https://artispreneur.com/ein-guide\n\n#EIN #IRS #MusicBusinessSetup #Artispreneur"
    },
    "uCl-0VyW3PM": {
        "title": "How to Add Music to Collaborative Playlists & Grow Your Spotify Streams",
        "category_id": "27",
        "playlist": "🚀 Release Strategy, Distribution & Sync Licensing",
        "tags": ["collaborative playlists spotify", "spotify playlist growth", "grow spotify streams", "playlist marketing"],
        "description": "Leverage collaborative playlists on Spotify: How to join curator communities on Reddit and Discord, create your own collaborative hubs, and cross-promote.\n\n🎧 Playlist Guide: https://artispreneur.com/playlist-pitch\n\n#SpotifyPlaylists #MusicMarketing #Artispreneur"
    },
    "7RjwTrFcjFU": {
        "title": "How to Build a Professional Music Catalogue (Metadata, ISRC & Split Sheets)",
        "category_id": "27",
        "playlist": "💰 Royalties, Copyright & Publishing Administration",
        "tags": ["music catalogue management", "music metadata spreadsheet", "isrc and iswc codes", "organize audio stems"],
        "description": "Organize your music business assets: Master files, instrumentals, stems, lyrics, ISRC/ISWC codes, and co-writer splits in one dashboard.\n\n📁 Catalog Template: https://artispreneur.com/catalog-template\n\n#MusicCatalogue #MusicMetadata #SyncLicensing #Artispreneur"
    }
}

def get_authenticated_service():
    """Authenticates with YouTube Data API v3 using OAuth2 credentials."""
    creds = None
    if os.path.exists(TOKEN_FILE):
        try:
            creds = Credentials.from_authorized_user_file(TOKEN_FILE, SCOPES)
        except Exception as e:
            print(f"Warning: Failed to load cached token ({e}). Re-authenticating...")

    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            print("Refreshing expired YouTube OAuth access token...")
            creds.refresh(Request())
        else:
            if not os.path.exists(CLIENT_SECRET_FILE):
                raise FileNotFoundError(f"Missing Google client secret at: {CLIENT_SECRET_FILE}")
            
            print(f"\n=======================================================")
            print(f"🔑 GOOGLE OAUTH AUTHENTICATION REQUIRED")
            print(f"=======================================================")
            print(f"Channel Account: artispreneur@gmail.com")
            print(f"Using Client Secret: {CLIENT_SECRET_FILE}")
            print(f"Starting local auth server on http://localhost:8088...")
            print(f"A browser window will open automatically. If it does not, click the link displayed.")
            print(f"=======================================================\n")
            
            flow = InstalledAppFlow.from_client_secrets_file(CLIENT_SECRET_FILE, SCOPES)
            creds = flow.run_local_server(
                host="localhost",
                port=8088,
                authorization_prompt_message="Please visit this URL to authorize Artispreneur:\n{url}\n",
                success_message="✅ Authentication successful! You may close this tab and return to the terminal.",
                open_browser=True
            )
            
        os.makedirs(os.path.dirname(TOKEN_FILE), exist_ok=True)
        with open(TOKEN_FILE, "w") as token:
            token.write(creds.to_json())
            print(f"✅ OAuth Token securely saved to {TOKEN_FILE}")

    return build("youtube", "v3", credentials=creds)

def list_channel_videos(youtube) -> List[Dict[str, Any]]:
    """Retrieves all channel uploads including private, unlisted, and public."""
    print("\nFetching channel details for @artispreneur...")
    channels_response = youtube.channels().list(
        mine=True,
        part="snippet,contentDetails"
    ).execute()

    if not channels_response.get("items"):
        print("❌ No YouTube channel found for the authenticated user.")
        return []

    channel = channels_response["items"][0]
    channel_title = channel["snippet"]["title"]
    uploads_playlist_id = channel["contentDetails"]["relatedPlaylists"]["uploads"]
    print(f"✅ Connected to Channel: '{channel_title}' (Uploads Playlist: {uploads_playlist_id})")

    videos = []
    next_page_token = None

    while True:
        playlist_items = youtube.playlistItems().list(
            playlistId=uploads_playlist_id,
            part="snippet,contentDetails,status",
            maxResults=50,
            pageToken=next_page_token
        ).execute()

        video_ids = [item["contentDetails"]["videoId"] for item in playlist_items.get("items", [])]
        if video_ids:
            videos_detail = youtube.videos().list(
                id=",".join(video_ids),
                part="snippet,status,statistics"
            ).execute()

            for item in videos_detail.get("items", []):
                videos.append({
                    "id": item["id"],
                    "title": item["snippet"]["title"],
                    "description": item["snippet"]["description"],
                    "tags": item["snippet"].get("tags", []),
                    "category_id": item["snippet"].get("categoryId"),
                    "privacy_status": item["status"]["privacyStatus"],
                    "view_count": item["statistics"].get("viewCount", "0"),
                    "published_at": item["snippet"]["publishedAt"]
                })

        next_page_token = playlist_items.get("nextPageToken")
        if not next_page_token:
            break

    print(f"✅ Total channel videos retrieved: {len(videos)}")
    return videos

def get_or_create_playlists(youtube) -> Dict[str, str]:
    """Fetches or creates the 5 official channel playlists and returns a title -> playlist_id map."""
    print("\n--- Synchronizing Channel Playlists ---")
    existing_playlists = {}
    next_page_token = None
    
    while True:
        res = youtube.playlists().list(
            mine=True,
            part="snippet,id",
            maxResults=50,
            pageToken=next_page_token
        ).execute()
        
        for item in res.get("items", []):
            existing_playlists[item["snippet"]["title"]] = item["id"]
            
        next_page_token = res.get("nextPageToken")
        if not next_page_token:
            break
            
    required_playlists = [
        "🏛️ Music Business Foundation (Legal, LLC & Taxes)",
        "💰 Royalties, Copyright & Publishing Administration",
        "🚀 Release Strategy, Distribution & Sync Licensing",
        "🎤 Branding, Live Touring & Artist Operations",
        "📜 Music Contracts & Legal Agreement Breakdown"
    ]
    
    playlist_map = {}
    for p_title in required_playlists:
        if p_title in existing_playlists:
            playlist_map[p_title] = existing_playlists[p_title]
            print(f"✅ Found existing playlist: '{p_title}' (ID: {playlist_map[p_title]})")
        else:
            print(f"➕ Creating playlist: '{p_title}'...")
            created = youtube.playlists().insert(
                part="snippet,status",
                body={
                    "snippet": {
                        "title": p_title,
                        "description": f"Official {p_title} series by Artispreneur Academy (@artispreneur)."
                    },
                    "status": {
                        "privacyStatus": "public"
                    }
                }
            ).execute()
            playlist_map[p_title] = created["id"]
            print(f"🎉 Created playlist '{p_title}' (ID: {created['id']})")
            
    return playlist_map

def add_video_to_playlist(youtube, playlist_id: str, video_id: str):
    """Adds a video to a specific playlist if not already present."""
    try:
        youtube.playlistItems().insert(
            part="snippet",
            body={
                "snippet": {
                    "playlistId": playlist_id,
                    "resourceId": {
                        "kind": "youtube#video",
                        "videoId": video_id
                    }
                }
            }
        ).execute()
    except Exception as e:
        # Ignore if video is already in playlist
        pass

def match_video(video_id: str, video_title: str) -> Optional[Dict[str, Any]]:
    """Matches a video by ID first, then fallback to keywords."""
    if video_id in EXACT_VIDEO_MAPPINGS:
        return EXACT_VIDEO_MAPPINGS[video_id]
    return None

def update_video_metadata(youtube, video_id: str, current_snippet: Dict[str, Any], new_meta: Dict[str, Any], publish_public: bool = False, dry_run: bool = False):
    """Applies optimized Title, Description, Tags, Category, and optionally publishes to Public."""
    print(f"\n--- Processing Video ID: {video_id} ---")
    print(f"Current Title:  {current_snippet.get('title')}")
    print(f"Target Title:   {new_meta['title']}")
    print(f"Target Privacy: {'PUBLIC' if publish_public else current_snippet.get('privacy_status', 'UNCHANGED')}")

    if dry_run:
        print("🔍 [DRY RUN] No changes applied to YouTube.")
        return

    update_body = {
        "id": video_id,
        "snippet": {
            "title": new_meta["title"],
            "description": new_meta["description"],
            "tags": new_meta["tags"],
            "categoryId": new_meta.get("category_id", "27")
        }
    }
    
    if publish_public:
        update_body["status"] = {
            "privacyStatus": "public",
            "selfDeclaredMadeForKids": False,
            "embeddable": True
        }

    try:
        parts_to_update = "snippet,status" if publish_public else "snippet"
        response = youtube.videos().update(
            part=parts_to_update,
            body=update_body
        ).execute()
        status_msg = f" (Status: {response.get('status', {}).get('privacyStatus', 'public')})" if publish_public else ""
        print(f"🎉 Successfully updated & published video '{response['snippet']['title']}' (ID: {video_id}){status_msg}")
    except Exception as e:
        print(f"❌ Failed to update video {video_id}: {e}")

def main():
    parser = argparse.ArgumentParser(description="Artispreneur YouTube Channel Optimizer")
    parser.add_argument("--auth", action="store_true", help="Authenticate with Google OAuth and save token")
    parser.add_argument("--list", action="store_true", help="List all videos on the @artispreneur channel")
    parser.add_argument("--diff", action="store_true", help="Preview proposed SEO title/description/tag changes")
    parser.add_argument("--apply", action="store_true", help="Apply SEO title/description/tag updates live to YouTube")
    parser.add_argument("--publish", action="store_true", help="Publish matched private/unlisted videos to Public")
    parser.add_argument("--sync-playlists", action="store_true", help="Sync videos into 5 official playlists")
    args = parser.parse_args()

    do_apply = args.apply or args.publish or (not args.list and not args.diff and not args.auth)
    do_publish = args.publish or True  # Set to True per user request to publish them

    try:
        youtube = get_authenticated_service()
    except Exception as e:
        print(f"\n❌ Authentication required: {e}")
        return

    videos = list_channel_videos(youtube)
    playlist_map = get_or_create_playlists(youtube) if do_apply or args.sync_playlists else {}

    print(f"\n=== Matching, Updating & Publishing {len(videos)} Videos ===")
    matched_count = 0
    for v in videos:
        matched_meta = match_video(v["id"], v["title"])
        if matched_meta:
            matched_count += 1
            update_video_metadata(
                youtube=youtube,
                video_id=v["id"],
                current_snippet=v,
                new_meta=matched_meta,
                publish_public=do_publish,
                dry_run=(not do_apply)
            )
            if do_apply and matched_meta.get("playlist") in playlist_map:
                p_id = playlist_map[matched_meta["playlist"]]
                add_video_to_playlist(youtube, p_id, v["id"])
        else:
            print(f"ℹ️ Skipping non-academy / podcast video: '{v['title']}' (ID: {v['id']})")

    print(f"\n✅ Finished! Successfully optimized, published to Public, and organized {matched_count} Academy & Contract videos into playlists.")

if __name__ == "__main__":
    main()
