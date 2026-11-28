import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { z } from "zod";
import { CloudSun, Droplets, Eye, EyeOff, Loader2, Sprout } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import farmScene from "@/assets/farm-scene.png";

const authSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

type Errors = Partial<Record<"email" | "password" | "form", string>>;

function friendlyError(message: string) {
  if (/invalid login credentials/i.test(message)) return "Incorrect email or password.";
  if (/already registered/i.test(message)) return "This email is already registered. Log in instead.";
  if (/email not confirmed/i.test(message)) return "Please confirm your email address first; check your inbox.";
  if (/failed to fetch|network/i.test(message))
    return "Cannot reach the FarmBuddy database. Check your internet connection or the Supabase settings in .env.";
  return message;
}

const FEATURES = [
  { icon: Droplets, text: "Irrigation decisions from soil moisture and rain forecast" },
  { icon: CloudSun, text: "Live local weather with 5-day outlook" },
  { icon: Sprout, text: "Machine-learning crop recommendations" },
];

const Auth = () => {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const { toast } = useToast();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  if (!authLoading && user) {
    const from = (location.state as { from?: string } | null)?.from ?? "/";
    return <Navigate to={from} replace />;
  }

  const isLogin = mode === "login";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = authSchema.safeParse({ email, password });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) next[issue.path[0] as "email" | "password"] ??= issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    setSubmitting(true);
    const credentials = parsed.data as { email: string; password: string };
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword(credentials);
        if (error) setErrors({ form: friendlyError(error.message) });
      } else {
        const { data, error } = await supabase.auth.signUp({
          ...credentials,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (error) {
          setErrors({ form: friendlyError(error.message) });
        } else if (!data.session) {
          toast({ title: "Check your inbox", description: "Confirm your email address, then log in." });
          setMode("login");
        }
      }
    } catch (err) {
      setErrors({ form: friendlyError((err as Error).message) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden lg:block">
        <img src={farmScene} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[hsl(158_40%_8%)] via-[hsl(158_40%_8%/0.55)] to-transparent" />
        <div className="relative flex h-full flex-col justify-end p-12 text-white">
          <h2 className="max-w-md font-display text-4xl font-bold leading-tight">Water smarter. Grow better.</h2>
          <ul className="mt-6 space-y-3">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/90">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 backdrop-blur">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm animate-fade-up">
          <div className="mb-10 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Sprout className="h-6 w-6" />
            </span>
            <div>
              <p className="font-display text-xl font-bold">FarmBuddy</p>
              <p className="text-xs text-muted-foreground">Smart farming & irrigation decision support</p>
            </div>
          </div>

          <h1 className="font-display text-2xl font-bold">{isLogin ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isLogin ? "Log in to monitor your fields." : "Start monitoring your farm in minutes."}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@farm.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email}
                className={cn("h-11", errors.email && "border-destructive")}
              />
              {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  placeholder={isLogin ? "Your password" : "At least 6 characters"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!errors.password}
                  className={cn("h-11 pr-10", errors.password && "border-destructive")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
            </div>

            {errors.form && (
              <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {errors.form}
              </p>
            )}

            <Button type="submit" className="h-11 w-full text-base" disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isLogin ? "Log in" : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {isLogin ? "New to FarmBuddy?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(isLogin ? "signup" : "login");
                setErrors({});
              }}
              className="font-medium text-primary hover:underline"
            >
              {isLogin ? "Create an account" : "Log in"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Auth;
