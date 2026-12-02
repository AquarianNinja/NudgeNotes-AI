'use client';

import * as React from 'react';
import { Check, Copy } from 'lucide-react';
import { Banner, IconButton, SegmentedTabs, useToast } from '@/components/ui';

type Tool = 'claude' | 'chatgpt' | 'gemini' | 'cursor';

export function CopyField({ value, label }: { value: string; label: string }) {
  const toast = useToast();
  const [done, setDone] = React.useState(false);
  return (
    <div className="flex items-center gap-2 rounded-xl border border-divider bg-surface-2 py-1 pl-3.5 pr-1">
      <code className="min-w-0 flex-1 truncate font-mono text-[13px]" aria-label={label}>
        {value}
      </code>
      <IconButton
        label={`Copy ${label}`}
        size="sm"
        variant="plain"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          } catch {
            toast('Copying was blocked — select the text instead.', 'danger');
          }
        }}
      >
        {done ? <Check className="size-4" /> : <Copy className="size-4" />}
      </IconButton>
    </div>
  );
}

function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-xl border border-divider bg-surface-2 p-3.5 pr-12 font-mono text-[12.5px] leading-relaxed scrollbar-thin" aria-label={label}>
        {code}
      </pre>
      <div className="absolute right-1.5 top-1.5">
        <CopyButton value={code} label={label} />
      </div>
    </div>
  );
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = React.useState(false);
  return (
    <IconButton
      label={`Copy ${label}`}
      size="sm"
      variant="plain"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* selection fallback */
        }
      }}
    >
      {done ? <Check className="size-4" /> : <Copy className="size-4" />}
    </IconButton>
  );
}

/** Step-by-step connection guides for Claude, ChatGPT, Gemini and Cursor (APP01-F077.1). */
export function SetupGuides({ serverUrl, reachability }: { serverUrl: string; reachability: 'local_only' | 'public_https' | 'insecure' }) {
  const [tool, setTool] = React.useState<Tool>('claude');
  const cloudWarning =
    reachability === 'public_https' ? null : (
      <Banner tone="warning" title={reachability === 'local_only' ? 'Cloud AI tools can’t reach this address' : 'This address is not HTTPS'}>
        {reachability === 'local_only'
          ? 'Claude and ChatGPT connect from the internet, so they need Nudge Notes on a public HTTPS address. Gemini CLI and Cursor run on your computer and can connect now with a personal token.'
          : 'Remote AI tools only sign in over HTTPS. Ask your administrator to serve Nudge Notes over HTTPS.'}
      </Banner>
    );
  const geminiJson = `{
  "mcpServers": {
    "nudge-notes": {
      "httpUrl": "${serverUrl}",
      "headers": { "Authorization": "Bearer $NUDGE_MCP_TOKEN" }
    }
  }
}`;
  const cursorJson = `{
  "mcpServers": {
    "nudge-notes": {
      "url": "${serverUrl}",
      "headers": { "Authorization": "Bearer \${env:NUDGE_MCP_TOKEN}" }
    }
  }
}`;
  return (
    <div className="flex flex-col gap-4">
      <SegmentedTabs<Tool>
        ariaLabel="Setup guide"
        value={tool}
        onChange={setTool}
        tabs={[
          { value: 'claude', label: 'Claude' },
          { value: 'chatgpt', label: 'ChatGPT' },
          { value: 'gemini', label: 'Gemini' },
          { value: 'cursor', label: 'Cursor' },
        ]}
      />
      <div role="tabpanel" aria-label={`${tool} setup`} className="flex flex-col gap-3">
        {(tool === 'claude' || tool === 'chatgpt') && cloudWarning}
        {tool === 'claude' && (
          <ol className="flex list-decimal flex-col gap-2.5 pl-5 text-[14px]">
            <li>Turn on “Allow AI tools to read my meetings” above.</li>
            <li>
              In Claude, open <strong>Settings → Connectors</strong> and choose <strong>Add custom connector</strong>.
            </li>
            <li>
              Name it “Nudge Notes” and paste this server address:
              <div className="mt-2">
                <CopyField value={serverUrl} label="MCP server address" />
              </div>
            </li>
            <li>Choose Connect. A Nudge Notes page opens — pick exactly what Claude may read, then Approve.</li>
            <li>In a chat, turn the connector on from the tools menu and ask, for example, “What did we decide in my last client meeting?”</li>
          </ol>
        )}
        {tool === 'chatgpt' && (
          <ol className="flex list-decimal flex-col gap-2.5 pl-5 text-[14px]">
            <li>Turn on “Allow AI tools to read my meetings” above.</li>
            <li>
              In ChatGPT, open <strong>Settings → Apps &amp; Connectors → Advanced</strong> and turn on developer mode (availability depends on your ChatGPT plan).
            </li>
            <li>
              Create a connector, paste the server address and choose <strong>OAuth</strong> for authentication:
              <div className="mt-2">
                <CopyField value={serverUrl} label="MCP server address" />
              </div>
            </li>
            <li>Approve the Nudge Notes permission page that opens.</li>
            <li>In a chat, pick the connector from the tools menu.</li>
          </ol>
        )}
        {tool === 'gemini' && (
          <ol className="flex list-decimal flex-col gap-2.5 pl-5 text-[14px]">
            <li>Turn on “Allow AI tools to read my meetings”, then create a personal token below with only the permissions you want.</li>
            <li>
              Store the token in an environment variable named <code className="font-mono">NUDGE_MCP_TOKEN</code> using your shell profile or a password manager — not in a command you type, where it would be saved in your history.
            </li>
            <li>
              Add Nudge Notes to <code className="font-mono">~/.gemini/settings.json</code>:
              <div className="mt-2">
                <CodeBlock code={geminiJson} label="Gemini CLI settings" />
              </div>
            </li>
            <li>
              Start Gemini CLI and run <code className="font-mono">/mcp</code> to check that “nudge-notes” is connected.
            </li>
          </ol>
        )}
        {tool === 'cursor' && (
          <ol className="flex list-decimal flex-col gap-2.5 pl-5 text-[14px]">
            <li>Turn on “Allow AI tools to read my meetings”, then create a personal token below.</li>
            <li>
              Store it in an environment variable named <code className="font-mono">NUDGE_MCP_TOKEN</code> (never paste it into a shared file).
            </li>
            <li>
              In Cursor, open <strong>Settings → MCP</strong> and add a server, or edit <code className="font-mono">~/.cursor/mcp.json</code>:
              <div className="mt-2">
                <CodeBlock code={cursorJson} label="Cursor MCP settings" />
              </div>
            </li>
            <li>Reload MCP servers in Cursor and check that “nudge-notes” shows as connected.</li>
          </ol>
        )}
        <p className="text-[12.5px] text-fg-2">Menu names can differ slightly between versions of each app. Then use “Test connection” to check everything on this side.</p>
      </div>
    </div>
  );
}
