import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-sm text-center animate-fade-up">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary">
          <Sprout className="h-7 w-7" />
        </span>
        <p className="mt-6 font-display text-5xl font-bold">404</p>
        <h1 className="mt-2 text-lg font-semibold">Nothing growing here</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          The page <code className="rounded bg-muted px-1 py-0.5 text-xs">{location.pathname}</code> does not exist.
        </p>
        <Button asChild className="mt-6 gap-2">
          <Link to="/">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
