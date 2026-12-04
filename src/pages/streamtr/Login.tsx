import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/contexts/AppContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { TurnstileBox } from "@/components/streamtr/TurnstileBox";
import { Play } from "lucide-react";
import hero from "@/assets/hero-1.jpg";

// Existing administrators can sign in; visitor registration is disabled.
export default function Login() {
  const { signIn } = useApp();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email || !password) return;
    if (!captchaToken) {
      toast({ title: "Doğrulama gerekli", description: "Lütfen güvenlik doğrulamasını tamamla.", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const { error } = await signIn(email, password, captchaToken);
      if (error) {
        toast({ title: "Giriş başarısız", description: error, variant: "destructive" });
      } else {
        nav("/admin", { replace: true });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen">
      <img src={hero} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
      <div className="absolute inset-0 bg-background/70" />
      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="px-6 py-6 md:px-12">
          <div className="inline-flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-md border border-primary/30 bg-primary text-white">
              <Play className="h-4 w-4 fill-current" />
            </span>
            <span className="text-3xl font-black leading-none tracking-tight">
              <span className="text-foreground">Reels</span><span className="text-primary">Porn</span>
            </span>
          </div>
        </header>
        <div className="grid flex-1 place-items-center px-4">
          <form onSubmit={onSubmit} className="w-full max-w-md space-y-5 rounded-lg border border-border bg-background/90 p-8 backdrop-blur md:p-12">
            <h1 className="text-3xl font-bold">Yönetici Girişi</h1>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              autoComplete="username" placeholder="E-posta" className="h-12 bg-secondary border-border" />
            <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password" placeholder="Şifre" className="h-12 bg-secondary border-border" />
            <TurnstileBox onToken={setCaptchaToken} />
            <Button type="submit" disabled={busy} className="h-12 w-full bg-primary font-bold text-base hover:bg-primary/90">
              {busy ? "Lütfen bekle..." : "Giriş Yap"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
