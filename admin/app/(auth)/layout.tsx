export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#223454] via-[#2a4068] to-[#1a2840] p-4">
      {children}
    </div>
  );
}
