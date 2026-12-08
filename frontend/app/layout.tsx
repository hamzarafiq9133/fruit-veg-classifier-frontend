export const metadata = { title: 'Fruit & Vegetable Classification — MobileNetV2', description: 'Upload a fruit or vegetable image and let MobileNetV2 identify it.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body style={{ margin: 0 }}>{children}</body></html>);
}
