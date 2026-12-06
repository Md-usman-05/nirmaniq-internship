"use client";

import { useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ReplayButton() {
  const [reloading, setReloading] = useState(false);

  const handleReplay = () => {
    setReloading(true);
    window.location.reload();
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={reloading}
      onClick={handleReplay}
      className="min-w-[165px]"
    >
      {reloading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          Reloading...
        </>
      ) : (
        <>
          <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
          Replay Skeletons
        </>
      )}
    </Button>
  );
}