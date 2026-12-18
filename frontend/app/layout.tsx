import "./globals.css";
export const metadata = {
  title: "Ask My Docs",
  description:
    "Ask questions about your documents with Azure OpenAI and FAISS.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
