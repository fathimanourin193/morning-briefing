export default function Privacy() {
  return (
    <main className="p-8 max-w-2xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Privacy Policy</h1>
      <p>Morning Briefing is a personal app used only by its owner.</p>
      <h2 className="font-semibold">What it accesses</h2>
      <p>Read-only access to Gmail and Google Calendar, only after you sign in with Google. It never sends, deletes or changes emails or events.</p>
      <h2 className="font-semibold">What it stores</h2>
      <p>Sender, subject and date of recent emails, a short text preview of important emails, today&apos;s calendar events, and the daily briefing. Data is stored in a private database.Emails and events are automatically deleted after 7 days</p>
      <h2 className="font-semibold">AI processing</h2>
      <p>Important emails and events are summarized with Google Gemini. Bank, OTP and payment emails are never sent to the AI. Only a reminder with the sender&apos;s name is shown.</p>
      <h2 className="font-semibold">Sharing</h2>
      <p>Your data is never sold or shared with anyone.</p>
      <h2 className="font-semibold">Your controls</h2>
      <p>Emails and events are deleted automatically after 7 days. Google sign-in tokens are stored encrypted. You can delete all stored data, or disconnect Google (which revokes the app&apos;s access), at any time from the dashboard.</p>
      <h2 className="font-semibold">Contact</h2>
      <p>Questions: contact the app owner through the Google Cloud project&apos;s support email.</p>
    </main>
  );
}