const CONFIG = {
  EMAIL: "vvenkateswarareddy83@gmail.com",
  MODEL: "gemini-3.8-flash",
  TIMEZONE: "Asia/Kolkata",
  SHEET_NAME: "Question History",
  CHECK_INTERVAL_MINUTES: 5,
  EARLIEST_MINUTE: 60,  // 1:00 AM
  LATEST_TARGET_MINUTE: 235 // 3:55 AM
};


// MAIN SETUP — RUN THIS ONCE
function setupAutomation() {

  const ss = SpreadsheetApp.openById(
  "1D_LMb2rmmc5VrrsRxHK4N_NpPXjXxyGuGtUNlss6WVo"
);

  if (!ss) {
    throw new Error("Open this script from your Google Sheet.");
  }

  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);

  if (!sheet) {
    throw new Error("Question History sheet not found.");
  }

  const headers = [
    "Date",
    "Category",
    "Question Number",
    "Question",
    "Difficulty",
    "Logic Tag"
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

  PropertiesService.getScriptProperties()
    .setProperty("SPREADSHEET_ID", ss.getId());

  const props = PropertiesService.getScriptProperties();

  if (!props.getProperty("START_DATE")) {
    props.setProperty("START_DATE", getToday());
  }

  // Remove existing automation triggers to avoid duplicates.
  ScriptApp.getProjectTriggers().forEach(trigger => {
    if (trigger.getHandlerFunction() === "dailyAutomation") {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  // Check every five minutes.
  ScriptApp.newTrigger("dailyAutomation")
    .timeBased()
    .everyMinutes(5)
    .create();

  Logger.log("Automation setup successful.");
}


// DAILY SCHEDULER
 function dailyAutomation() {

  const props = PropertiesService.getScriptProperties();
  const today = getToday();

  // Prevent multiple emails on the same day.
  if (props.getProperty("LAST_SENT_DATE") === today) {
    return;
  }

  let targetDate = props.getProperty("TARGET_DATE");
  let targetMinute = props.getProperty("TARGET_MINUTE");

  // Select one random delivery time for each day.
  if (targetDate !== today) {

    targetMinute = String(
      Math.floor(
        Math.random() *
        (CONFIG.LATEST_TARGET_MINUTE -
         CONFIG.EARLIEST_MINUTE + 1)
      ) + CONFIG.EARLIEST_MINUTE
    );

    props.setProperty("TARGET_DATE", today);
    props.setProperty("TARGET_MINUTE", targetMinute);
  }

  const now = new Date();

  const currentMinute =
    Number(Utilities.formatDate(now, CONFIG.TIMEZONE, "H")) * 60 +
    Number(Utilities.formatDate(now, CONFIG.TIMEZONE, "m"));

  // Send only between 1:00 AM and 4:00 AM IST.
  if (
    currentMinute >= Number(targetMinute) &&
    currentMinute < 240
  ) {
    sendDailyPractice();
  }
}

// GENERATE AND SEND QUESTIONS
function sendDailyPractice() {

  const lock = LockService.getScriptLock();

  if (!lock.tryLock(10000)) {
    return;
  }

  try {

    const props = PropertiesService.getScriptProperties();
    const today = getToday();

    if (props.getProperty("LAST_SENT_DATE") === today) {
      return;
    }

    const questions = generateQuestions();

    validateQuestions(questions);

    const sheet = getHistorySheet();

    const emailBody = buildEmail(questions);

    GmailApp.sendEmail(
      CONFIG.EMAIL,
      "Daily Data Engineering Interview Practice - " + today,
      emailBody
    );

    // Record questions only after successful email sending.
    const rows = questions.map((q, index) => [
      today,
      q.category,
      index + 1,
      q.question,
      q.difficulty,
      q.logicTag
    ]);

    sheet.getRange(
      sheet.getLastRow() + 1,
      1,
      rows.length,
      6
    ).setValues(rows);

    props.setProperty("LAST_SENT_DATE", today);

    Logger.log("Daily interview email sent successfully.");

  } finally {
    lock.releaseLock();
  }
}


// GEMINI QUESTION GENERATION
function generateQuestions() {

  const apiKey = PropertiesService.getScriptProperties()
    .getProperty("GEMINI_API_KEY");

  if (!apiKey) {
    throw new Error("Gemini API key missing.");
  }

  const history = getRecentHistory();

  const startDate = PropertiesService.getScriptProperties()
    .getProperty("START_DATE");

  const daysElapsed = Math.floor(
    (new Date(getToday()) - new Date(startDate)) / 86400000
  );

  let difficulty;

  if (daysElapsed < 7) {
    difficulty = "Basic to intermediate";
  } else if (daysElapsed < 14) {
    difficulty = "Intermediate";
  } else if (daysElapsed < 21) {
    difficulty = "Intermediate to advanced";
  } else {
    difficulty = "Advanced real-world interview level";
  }

  const prompt = `
You are a senior Data Engineering interviewer.

Generate exactly 9 fresh interview questions.

CANDIDATE PROFILE:
- Fresher to 1 year of experience.
- Switching from Software Engineering to Data Engineering.
- Preparing for Azure Data Engineering roles.
- Learning Python, SQL, PySpark and Azure.

REQUIRED DISTRIBUTION:
1. Exactly 3 Python questions.
2. Exactly 3 SQL questions.
3. Exactly 3 Azure Data Engineering questions.

PYTHON:
Focus on practical coding, file handling, CSV, dictionaries,
lists, functions, exception handling, data transformation and
Data Engineering scenarios.

SQL:
Focus on joins, subqueries, CTEs, window functions, ranking,
aggregations, stored procedures and real-world data problems.

AZURE:
Cover Azure Data Factory, ADLS Gen2, Databricks, PySpark,
Synapse Analytics, ETL/ELT, pipelines, monitoring and architecture.

DIFFICULTY:
${difficulty}

PROGRESSION:
Increase difficulty gradually over time.
Include realistic interview scenarios appropriate to the
candidate's experience level.

NO ANSWERS:
Do not provide answers, hints, explanations or solutions.

NO REPETITION:
Avoid repeating previous questions and their underlying
problem-solving logic.
Do not merely change table names, column names, numbers,
business examples or programming languages.
Use genuinely different scenarios and approaches.

PREVIOUSLY SENT QUESTIONS:
${JSON.stringify(history)}

OUTPUT:
Return valid JSON only, with exactly this structure:

{
  "questions": [
    {
      "category": "Python",
      "question": "Question text",
      "difficulty": "Intermediate",
      "logicTag": "Short description of the underlying problem logic"
    }
  ]
}

There must be exactly 9 questions:
3 Python, 3 SQL and 3 Azure.

Each logicTag should identify the underlying problem-solving
pattern, not simply repeat the question title.
`;

  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/" +
    CONFIG.MODEL + ":generateContent";

  const payload = {
    contents: [{
      parts: [{
        text: prompt
      }]
    }],
    generationConfig: {
      temperature: 0.8,
      responseMimeType: "application/json"
    }
  };

  const response = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: {
      "x-goog-api-key": apiKey
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  const result = JSON.parse(response.getContentText());

  if (response.getResponseCode() !== 200) {
    throw new Error(JSON.stringify(result));
  }

  const output =
    result.candidates[0].content.parts[0].text;

  const parsed = JSON.parse(output);

  return parsed.questions;
}


// VALIDATE THE QUESTIONS
function validateQuestions(questions) {

  if (!Array.isArray(questions) || questions.length !== 9) {
    throw new Error("Gemini did not generate exactly 9 questions.");
  }

  const counts = {
    Python: 0,
    SQL: 0,
    Azure: 0
  };

  const seen = new Set();

  questions.forEach(q => {

    if (!counts.hasOwnProperty(q.category)) {
      throw new Error("Invalid category: " + q.category);
    }

    counts[q.category]++;

    if (!q.question || !q.difficulty || !q.logicTag) {
      throw new Error("Question fields are incomplete.");
    }

    const normalized = q.question.toLowerCase().replace(/\W/g, "");

    if (seen.has(normalized)) {
      throw new Error("Duplicate question detected.");
    }

    seen.add(normalized);

  });

  if (
    counts.Python !== 3 ||
    counts.SQL !== 3 ||
    counts.Azure !== 3
  ) {
    throw new Error("Incorrect question distribution.");
  }
}


// READ PREVIOUS QUESTION HISTORY
function getRecentHistory() {

  const sheet = getHistorySheet();

  if (sheet.getLastRow() < 2) {
    return [];
  }

  const data = sheet.getRange(
    2, 1, sheet.getLastRow() - 1, 6
  ).getValues();

  return data.slice(-120).map(row => ({
    category: row[1],
    question: row[3],
    logicTag: row[5]
  }));
}


// GET SPREADSHEET
function getHistorySheet() {

  const id = PropertiesService.getScriptProperties()
    .getProperty("SPREADSHEET_ID");

  if (!id) {
    throw new Error("Run setupAutomation first.");
  }

  const ss = SpreadsheetApp.openById(id);

  const sheet = ss.getSheetByName(CONFIG.SHEET_NAME);

  if (!sheet) {
    throw new Error("Question History sheet not found.");
  }

  return sheet;
}


// EMAIL FORMATTING
function buildEmail(questions) {

  let body = "";

  body += "DATA ENGINEERING INTERVIEW PRACTICE\n";
  body += "====================================\n\n";

  body += "Date: " + getToday() + "\n";
  body += "Total Questions: 9\n\n";

  const categories = ["Python", "SQL", "Azure"];

  categories.forEach(category => {

    body += "\n" + category.toUpperCase() + "\n";
    body += "------------------------------\n";

    questions
      .filter(q => q.category === category)
      .forEach((q, index) => {

        body += "\n" + (index + 1) + ". ";
        body += q.question + "\n";
        body += "Difficulty: " + q.difficulty + "\n";

      });

  });

  body += "\n====================================\n";
  body += "No hints or answers included.\n";
  body += "Good luck with your preparation!\n";

  return body;
}


// DATE IN INDIA
function getToday() {

  return Utilities.formatDate(
    new Date(),
    CONFIG.TIMEZONE,
    "yyyy-MM-dd"
  );

}


// MANUAL TEST — SEND ONE EMAIL NOW
function sendTestPracticeEmail() {

  sendDailyPractice();

}
