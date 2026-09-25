#!/usr/bin/env python3
"""
Artispreneur Google Drive Video Uploader & Downloader
Author: Artispreneur Automation Agent
Description: Organizes, downloads, and uploads all Artispreneur Academy course & contract videos
to a structured folder on Google Drive.
"""

import os
import sys
import json
import argparse
import subprocess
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
    print("Error: Missing Google API dependencies.")
    sys.exit(1)

SCOPES = [
    "https://www.googleapis.com/auth/drive.file",
    "https://www.googleapis.com/auth/drive"
]

CLIENT_SECRET_FILE = "/Users/patmini/.hermes/google_client_secret.json"
DRIVE_TOKEN_FILE = os.path.expanduser("~/.hermes/gdrive_token.json")
LOCAL_VIDEOS_DIR = "/Users/patmini/Downloads/mp4-exports-under-25mb"

# Folder Category Mapping
CATEGORY_SUBFOLDERS = {
    "01_Music_Business_Foundation": [
        "academy-course-video.mp4",
        "artispreneur-intro.mp4",
        "course-video-set-up-a-business-llc-or-c-corp.mp4",
        "ein-course-video.mp4",
        "course-video-set-up-a-business-bank-account-for-artists.mp4",
        "course-video-file-your-business-taxes-as-an-artist.mp4",
        "contract-video-llc-operating-agreement.mp4"
    ],
    "02_Royalties_Copyright_Publishing": [
        "course-video-copyrighting-your-music.mp4",
        "course-video-add-songs-to-your-pro-account.mp4",
        "course-video-trademarking-your-music-or-brand.mp4",
        "course-video-create-a-music-catalogue.mp4",
        "contract-video-split-sheet-agreement.mp4"
    ],
    "03_Release_Distribution_Sync": [
        "course-video-distribute-your-music.mp4",
        "course-video-distribute-your-music-like-a-pro.mp4",
        "course-video-music-licensing.mp4",
        "course-video-submit-music-to-blogs-and-playlists.mp4",
        "playlist-course-video.mp4",
        "contract-video-music-licensing-agreement.mp4",
        "contract-video-talent-release-form.mp4",
        "contract-video-video-release-form.mp4"
    ],
    "04_Branding_Touring_CRM": [
        "course-video-branding-yourself-as-an-artist.mp4",
        "course-video-book-and-promote-your-own-shows.mp4",
        "course-video-set-up-a-crm-to-manage-contacts-hubspot.mp4",
        "course-video-set-up-and-integrate-a-crm-for-your-business.mp4",
        "course-video-network-in-the-music-industry.mp4",
        "contract-video-artist-management-agreement.mp4",
        "contract-video-artist-agent-agreement.mp4"
    ],
    "05_Contracts_Legal_Agreements": [
        "course-video-music-contracts.mp4",
        "contract-video-artist-collaboration-agreement.mp4",
        "contract-video-artist-recording-contract.mp4",
        "contract-video-artistlabel-recording-agreement.mp4",
        "contract-video-artistvenue-agreement.mp4",
        "contract-video-band-booking-agreement.mp4",
        "contract-video-dj-booking-agreement.mp4",
        "contract-video-master-producer-talent-agreement.mp4",
        "contract-video-music-production-agreement.mp4",
        "contract-video-performance-venue-agreement.mp4",
        "contract-video-producercomposer-agreement.mp4",
        "contract-video-sponsorship-agreement.mp4",
        "contract-video-studio-time-contract.mp4",
        "contract-video-work-for-hire-agreement.mp4",
        "contract-video-artist-influencer-agreement.mp4"
    ]
}

def get_drive_service():
    """Authenticates with Google Drive API."""
    creds = None
    if os.path.exists(DRIVE_TOKEN_FILE):
        try:
            creds = Credentials.from_authorized_user_file(DRIVE_TOKEN_FILE, SCOPES)
        except Exception as e:
            print(f"Warning: Failed to load cached token ({e}). Re-authenticating...")

    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            print("Refreshing expired Google Drive access token...")
            creds.refresh(Request())
        else:
            print(f"\n=======================================================")
            print(f"🔑 GOOGLE DRIVE AUTHENTICATION REQUIRED")
            print(f"=======================================================")
            print(f"Account: artispreneur@gmail.com")
            print(f"A browser window will open to authorize Google Drive access.")
            print(f"=======================================================\n")
            
            flow = InstalledAppFlow.from_client_secrets_file(CLIENT_SECRET_FILE, SCOPES)
            creds = flow.run_local_server(
                host="localhost",
                port=8089,
                authorization_prompt_message="Please visit this URL to authorize Google Drive:\n{url}\n",
                success_message="✅ Google Drive Authentication successful! You may close this tab.",
                open_browser=True
            )
            
        os.makedirs(os.path.dirname(DRIVE_TOKEN_FILE), exist_ok=True)
        with open(DRIVE_TOKEN_FILE, "w") as token:
            token.write(creds.to_json())
            print(f"✅ Google Drive Token saved to {DRIVE_TOKEN_FILE}")

    return build("drive", "v3", credentials=creds)

def get_or_create_folder(drive_service, folder_name: str, parent_id: Optional[str] = None) -> str:
    """Gets an existing folder by name or creates a new one."""
    query = f"name = '{folder_name}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
    if parent_id:
        query += f" and '{parent_id}' in parents"
    
    results = drive_service.files().list(
        q=query,
        spaces="drive",
        fields="files(id, name)"
    ).execute()
    
    files = results.get("files", [])
    if files:
        return files[0]["id"]
    
    folder_metadata = {
        "name": folder_name,
        "mimeType": "application/vnd.google-apps.folder"
    }
    if parent_id:
        folder_metadata["parents"] = [parent_id]
        
    folder = drive_service.files().create(
        body=folder_metadata,
        fields="id"
    ).execute()
    return folder.get("id")

def upload_file_to_drive(drive_service, file_path: str, parent_folder_id: str):
    """Uploads a video file to Google Drive under the specified folder."""
    filename = os.path.basename(file_path)
    
    # Check if already uploaded
    query = f"name = '{filename}' and '{parent_folder_id}' in parents and trashed = false"
    results = drive_service.files().list(q=query, spaces="drive", fields="files(id, name)").execute()
    if results.get("files"):
        print(f"⏩ '{filename}' already exists on Google Drive (Skipping).")
        return results["files"][0]["id"]
        
    print(f"📤 Uploading '{filename}' ({os.path.getsize(file_path) / (1024*1024):.1f} MB)...")
    file_metadata = {
        "name": filename,
        "parents": [parent_folder_id]
    }
    media = MediaFileUpload(
        file_path,
        mimetype="video/mp4",
        resumable=True
    )
    
    uploaded_file = drive_service.files().create(
        body=file_metadata,
        media_body=media,
        fields="id, name, webViewLink"
    ).execute()
    
    print(f"🎉 Uploaded '{filename}' (ID: {uploaded_file.get('id')})")
    return uploaded_file.get("id")

def main():
    print("\n=== Artispreneur Google Drive Video Vault Sync ===")
    
    # Verify local video files directory
    if not os.path.exists(LOCAL_VIDEOS_DIR):
        print(f"❌ Local videos directory not found at: {LOCAL_VIDEOS_DIR}")
        return
        
    local_files = [f for f in os.listdir(LOCAL_VIDEOS_DIR) if f.endswith(".mp4")]
    print(f"📁 Found {len(local_files)} video files in {LOCAL_VIDEOS_DIR}")
    
    try:
        drive_service = get_drive_service()
    except Exception as e:
        print(f"❌ Authentication error: {e}")
        return
        
    # 1. Create Root Folder
    root_folder_name = "Artispreneur Academy - Video Vault"
    root_folder_id = get_or_create_folder(drive_service, root_folder_name)
    print(f"✅ Root Google Drive Folder: '{root_folder_name}' (ID: {root_folder_id})")
    
    # 2. Create Category Subfolders and upload
    total_uploaded = 0
    for subfolder_name, expected_files in CATEGORY_SUBFOLDERS.items():
        print(f"\n--- Subfolder: {subfolder_name} ---")
        subfolder_id = get_or_create_folder(drive_service, subfolder_name, parent_id=root_folder_id)
        
        for fname in expected_files:
            fpath = os.path.join(LOCAL_VIDEOS_DIR, fname)
            if os.path.exists(fpath):
                upload_file_to_drive(drive_service, fpath, subfolder_id)
                total_uploaded += 1
            else:
                print(f"⚠️ File not found locally: {fname}")
                
    # Check for any remaining files not in specific subfolders
    misc_folder_id = None
    for fname in local_files:
        already_categorized = any(fname in file_list for file_list in CATEGORY_SUBFOLDERS.values())
        if not already_categorized:
            if not misc_folder_id:
                misc_folder_id = get_or_create_folder(drive_service, "06_Additional_Media", parent_id=root_folder_id)
            fpath = os.path.join(LOCAL_VIDEOS_DIR, fname)
            upload_file_to_drive(drive_service, fpath, misc_folder_id)
            total_uploaded += 1
            
    print(f"\n=======================================================")
    print(f"🎉 GOOGLE DRIVE UPLOAD COMPLETE!")
    print(f"Total videos organized & uploaded: {total_uploaded}")
    print(f"Google Drive Root Folder: https://drive.google.com/drive/folders/{root_folder_id}")
    print(f"=======================================================\n")

if __name__ == "__main__":
    main()
