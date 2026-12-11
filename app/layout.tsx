import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Membership Submission | Wole Marvel Entertainment",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
