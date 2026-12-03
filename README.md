# Habit Tracker

A simple habit tracker for Android that helps you stay consistent, keep track of your daily routines, and see how you're progressing over time, all from your phone's home screen.
I built this because I wanted a straightforward way to keep up with my habits without having to rely on complicated or paid apps.

## Download

You can install the app directly on your Android device:

**[Download APK](https://github.com/udsau/Habit-tracker/releases/download/v2.0.0/habits.apk)**

Once downloaded, open the `.apk` file on your phone and install. You may need to allow installation from unknown sources if prompted.

## Features

- **Habit Management:** Add & delete your habits.
- **Daily & Weekly Check-ins:** Keep track of your habits throughout the week (Monday to Sunday) and keep an eye on your current and best streaks.
- **Custom Weekly Goals:** Set individual goals for each habit, from 1 to 7 times a week. Whether it's going to the gym five times a week or building a daily routine, you can set things up the way you want!
- **Progress & Analytics:** Get a breakdown of your weekly progress, see which habits you're most and least consistent with, check your overall monthly score, and explore your activity through a yearly heatmap.
- **Past Weeks:** Go back and revisit previous weeks whenever you want. Past entries are available in read only mode.
- **Themes & Dark Mode:** Choose between two colour schemes, Golden Hour and Rose with both light and dark mode options.
- **Local Storage:** All your data stays on your device. There's no login, account system, or backend server.

## Home-Screen Widgets

One of the things I wanted to include was the ability to track habits without having to open the app every time. So, the app comes with two resizable Android home-screen widgets:

- **Today's Habits:** An interactive checklist that lets you view and tick off your daily habits right from your home screen. It also displays a live completion counter and automatically syncs changes with the main app.
- **Monthly Progress:** A compact chart showing your weekly completion bars and overall progress for the current month.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, Lucide React
- **Mobile Runtime:** Capacitor (`@capacitor/core`, `@capacitor/android`)
- **Native Android & Widgets:** Java (`WidgetBridge` Capacitor plugin, `AppWidgetProvider`, `RemoteViewsService`)
- **Charts & Drag-and-Drop:** Recharts, `@dnd-kit/core`, `@dnd-kit/sortable`
- **Storage:** On-device `localStorage` and Android `SharedPreferences` (for syncing data with the home-screen widgets)

## Note

Like my [Study Planner](https://github.com/udsau/Study-Planner), this is another little project I built primarily for myself. :]
There's no account system or cloud backend involved. Everything is stored locally on your device, so your habit data isn't being sent to an external server. One important thing to keep in mind, though: **uninstalling the app or clearing its storage/data will erase your saved habits and progress.** There's currently no cloud backup or data recovery. I have a few more ideas for this project, so I'll probably keep adding features, making improvements, and tweaking things as I use it myself. 

<sub> This project was built with heavy assistance from AI. I'm still learning Android app development and don't have much hands on experience with the Android side of things yet. I came up with the idea, planned the features, provided the instructions, and guided the development, while AI handled most of the actual coding and implementation. </sub>


