import './globals.css';
export const metadata = { title: 'DocLens: ask your documents', description: 'Upload documents and get cited answers.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
