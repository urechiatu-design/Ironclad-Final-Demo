export const metadata = {
  title: "IronClad Auto — AI Scheduling",
  description: "AI-powered scheduling and chat for IronClad Auto repair shop",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, background: "#0d0d0f" }}>
        {children}
      </body>
    </html>
  );
}
