export const metadata = {
  title: "Athon Billing API",
  description:
    "AI-powered claims management backend for Texas community behavioral health centers",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
          background: "#f6f8fb",
          color: "#13233f",
        }}
      >
        {children}
      </body>
    </html>
  );
}
