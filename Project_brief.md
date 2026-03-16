Tefillah — Project Brief
App Name

Tefillah

Purpose

Tefillah is a mobile app designed to help Christians build a consistent and intentional prayer life. It provides tools for prayer timing, habit tracking, gentle reminders, and accountability through small prayer circles. The experience should feel calm, respectful, and spiritually focused.

Core Idea

Encourage consistent prayer without pressure, gamification abuse, or distraction. The app should support reflection, personal growth, and supportive accountability.

Target Users

Christians who want help:

building consistent prayer habits

tracking prayer time

setting spiritual goals

receiving gentle reminders

staying accountable with trusted friends

Core Product Principles

Calm experience
The UI should feel peaceful and uncluttered.

No manipulation
Streaks, reminders, and nudges should encourage, not pressure.

Privacy first
Prayer content is private. Only minimal status (e.g., prayed today) can be shared in circles.

Simple accountability
Community features are supportive, not social-media-like.

Mobile-first design
Every screen must feel natural on a phone.

MVP Features
Authentication

Email/password signup

Login

Google sign-in

Email verification

Password reset

Prayer

Stopwatch prayer timer

Countdown prayer timer

Prayer session completion screen

Optional reflection note

Prayer history

Sessions under 1 minute are not recorded.

Dashboard

User progress overview including:

current streak

total minutes prayed

weekly prayer chart

average prayer length

active days this week

Prayer Goals

Users can create optional goals:

daily prayer goals

weekly prayer goals

Goals track progress but should not pressure users.

PrayerCircle (MVP)

Small accountability groups.

Users can:

create a circle

join a circle

see members in a circle

see whether each member has prayed today

Members can send nudges to encourage prayer.

No chat in MVP.

Nudges

A nudge sends a gentle push notification encouraging prayer.

Rules:

can only nudge someone who has not prayed today

max one nudge per member per day

no custom messages in MVP

Reminders

Users can create prayer reminders with:

time

days of week

enable/disable toggle

Uses push notifications.

Me (Profile + Settings)

Includes:

profile info

prayer stats summary

reminders

notifications

appearance

privacy

support

terms

privacy policy

delete account

Core Navigation

Bottom tabs:

Prayer
Dashboard
Circle
Goals
Me

Settings lives inside Me.

Tech Stack

Frontend

Expo

React Native

TypeScript

Expo Router

Backend

Supabase (auth + database)

Other tools

Expo Notifications

React Hook Form

Zod validation

Security Requirements

no hardcoded API keys

environment variables used properly

.env ignored in git

user input validated and sanitized

Supabase Row Level Security enabled

authentication required for protected data

rate limits for nudges

Out of Scope (for MVP)

Not included in the first version:

chat

voice prayers

AI features

donation prompts

sermon content

prayer journaling beyond short notes

social feed

leaderboards

Success Criteria for MVP

The MVP is successful if a user can:

Create an account

Start a prayer timer

Save a prayer session

See their prayer history

Receive a reminder

Join a prayer circle

See who prayed today

Send a nudge

Product Tone

Tefillah should feel:

calm

respectful

spiritually grounded

minimal

supportive

not addictive