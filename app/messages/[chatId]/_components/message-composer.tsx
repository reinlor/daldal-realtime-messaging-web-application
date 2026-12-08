// Copyright 2026 Rehneil Lor, Jordan Colinco
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

"use client";

import { useState } from "react";
import { AlertCircle, Paperclip, SendHorizontal } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

interface MessageComposerProps {
  sendError: string;
  draft: string;
  onDraftChange: (value: string) => void;
  onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => void;
}

export function MessageComposer({
  sendError,
  draft,
  onDraftChange,
  onSubmit,
}: MessageComposerProps) {
  const [attachNotice, setAttachNotice] = useState(false);

  return (
    <footer className="shrink-0 border-t border-border bg-background px-4 py-4 sm:px-8">
      <div className="mx-auto w-full max-w-3xl min-w-0 space-y-2.5">
        {sendError ? (
          <Alert variant="destructive" role="alert">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{sendError}</AlertDescription>
          </Alert>
        ) : null}

        {attachNotice ? (
          <p className="text-xs text-muted-foreground">
            File attachments are coming soon.
          </p>
        ) : null}

        <form onSubmit={onSubmit} className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="icon-lg"
            iconOnly
            title="File attachments coming soon"
            onClick={() => setAttachNotice((prev) => !prev)}
            leftIcon={<Paperclip className="h-5 w-5" />}
          >
            <span className="sr-only">Attach file</span>
          </Button>
          <div className="min-w-0 flex-1">
            <Input
              id="message-draft"
              aria-label="Write a message"
              value={draft}
              onChange={(e) => onDraftChange(e.target.value)}
              placeholder="Write a message..."
              className="cursor-text rounded-xl px-4"
            />
          </div>
          <Button
            type="submit"
            size="icon-lg"
            iconOnly
            disabled={!draft.trim()}
            leftIcon={<SendHorizontal className="h-5 w-5" />}
          >
            <span className="sr-only">Send message</span>
          </Button>
        </form>
      </div>
    </footer>
  );
}
