 # Daily Data Engineering Interview Automation

An AI-powered automation project designed to solve a real problem in my journey toward becoming an Azure Data Engineer: preparing for technical interviews consistently.

## Problem Statement

Preparing for Data Engineering interviews requires regular practice in Python, SQL, and Azure services.

Searching for questions every day, selecting relevant topics, and maintaining a consistent preparation schedule can become time-consuming.

I wanted to solve this problem by building an automated interview preparation system that delivers fresh technical questions directly to my email every day.

## Solution

I developed a daily interview preparation automation using Google Apps Script, Google Gemini API, Google Sheets, and Gmail.

The system automatically generates technical interview questions, sends them through email, and maintains a history of previously generated questions.

## Key Features

- Generates exactly 9 interview questions every day.
- 3 Python questions focused on practical Data Engineering concepts and coding.
- 3 SQL questions covering queries, joins, subqueries, CTEs, window functions, and real-world scenarios.
- 3 Azure Data Engineering questions covering Azure Data Factory, ADLS Gen2, Azure Databricks, Synapse Analytics, and related services.
- Automatically delivers questions through Gmail.
- Uses a randomized delivery target between 1 AM and 4 AM IST.
- Stores generated questions in Google Sheets.
- Maintains question history to help reduce repetition.
- Gradually increases question difficulty over time.
- Designed for fresher to 1-year experience Data Engineering interview preparation.

## Technology Stack

- Google Apps Script – Automation and scheduling.
- Google Gemini API – AI-powered question generation.
- Google Sheets – Question history and tracking.
- Gmail – Automated email delivery.
- JavaScript – Automation logic.

## Workflow

1. A time-driven Google Apps Script trigger executes the automation.
2. The system checks whether the daily email has already been sent.
3. Gemini API generates the interview preparation questions.
4. Questions are organized into Python, SQL, and Azure categories.
5. The generated questions are sent to Gmail.
6. Question history is stored in Google Sheets.
7. The system continues its daily execution automatically.

## Difficulty Progression

The system is designed to gradually increase question difficulty:

- Week 1: Basic to Intermediate
- Week 2: Intermediate
- Week 3: Intermediate to Advanced
- Week 4 onwards: Advanced and real-world scenarios

## Project Objective

My objective is to become an Azure Data Engineer.

Instead of relying only on manual interview preparation, I built this automation to make daily technical practice more consistent and structured.

This project also helped me gain practical experience with API integration, automation, scheduling, data tracking, and error handling.

## Future Improvements

- Improve semantic duplicate detection.
- Add a dashboard to track daily preparation progress.
- Introduce question-answer evaluation.
- Track weak technical areas.
- Add more Azure Data Engineering scenario-based questions.

## Author

Vemireddy Venkateswara Reddy

Aspiring Azure Data Engineer | Python | SQL | Azure | Data Engineering
