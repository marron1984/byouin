import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AA-HUB - 営業OS',
  description: '介護施設向け経営支援システム',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
