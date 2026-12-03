import { useEffect, useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { useCorpora, useCreateCorpus } from "@/hooks/useCorpora";
import { corpusDisplayName } from "@/lib/corpus";
import { formatUserError } from "@/lib/errors";
import { ErrorAlert } from "@/components/shared/ErrorAlert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FormSection } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import type { KnowledgeBase } from "@/types/api";
import { parseTopics, TOPICS_HINT } from "./topics";

type QueueRow = { id: number; name: string; topics: string };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Knowledge base to copy search settings from by default (e.g. the account's current one). */
  defaultCopyFrom?: string | null;
  onCreated?: (kb: KnowledgeBase) => void;
};

let nextRowId = 1;
const emptyRow = (): QueueRow => ({ id: nextRowId++, name: "", topics: "" });

export function CreateKnowledgeBaseDialog({ open, onOpenChange, defaultCopyFrom, onCreated }: Props) {
  const { data: corpora = [] } = useCorpora(open);
  const createCorpus = useCreateCorpus();
  const [name, setName] = useState("");
  const [queues, setQueues] = useState<QueueRow[]>(() => [emptyRow()]);
  const [copyFrom, setCopyFrom] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setQueues([emptyRow()]);
    setCopyFrom("");
    setError(null);
    setShowErrors(false);
  }, [open]);

  // Default source: the given knowledge base if it exists, else the first one. A choice the
  // admin already made survives a background refetch of the list.
  useEffect(() => {
    if (!open) return;
    const preferred = corpora.find((c) => c.corpus_id.toLowerCase() === (defaultCopyFrom ?? "").toLowerCase());
    setCopyFrom((current) =>
      current && corpora.some((c) => c.corpus_id === current)
        ? current
        : (preferred?.corpus_id ?? corpora[0]?.corpus_id ?? ""),
    );
  }, [open, corpora, defaultCopyFrom]);

  const nameMissing = name.trim() === "";
  const filledQueues = queues.filter((q) => q.name.trim() !== "");
  const noQueues = filledQueues.length === 0;
  const needsSource = corpora.length > 0 && !copyFrom;

  function updateRow(id: number, patch: Partial<QueueRow>) {
    setQueues((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (createCorpus.isPending) return;
    setShowErrors(true);
    if (nameMissing || noQueues || needsSource) return;
    setError(null);
    try {
      const kb = await createCorpus.mutateAsync({
        name: name.trim(),
        queues: filledQueues.map((q) => ({ name: q.name.trim(), topics: parseTopics(q.topics) })),
        copy_settings_from: copyFrom || null,
      });
      toast.success("Knowledge base created", { description: kb.name });
      onCreated?.(kb);
      onOpenChange(false);
    } catch (e) {
      setError(formatUserError(e));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg">
      <DialogContent>
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="contents">
          <DialogHeader>
            <DialogTitle>New knowledge base</DialogTitle>
            <DialogDescription>
              An empty knowledge base with its own queues. Add content afterwards on Document Import or Ingestion.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-6">
            <ErrorAlert message={error} />

            <Field label="Name" required error={showErrors && nameMissing ? "Enter a name" : undefined}>
              <Input
                dir="auto"
                value={name}
                maxLength={120}
                placeholder="e.g. Valu Support"
                onChange={(e) => setName(e.target.value)}
              />
            </Field>

            <FormSection
              title="Queues"
              description="Agents and the widget pick a queue to narrow what the assistant searches. Add at least one."
            >
              <div className="space-y-3">
                {queues.map((row, index) => (
                  <div key={row.id} className="flex items-start gap-2">
                    <div className="grid flex-1 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                      <Field
                        label={`Queue ${index + 1} name`}
                        error={showErrors && noQueues && index === 0 ? "Add at least one queue" : undefined}
                      >
                        <Input
                          dir="auto"
                          value={row.name}
                          maxLength={64}
                          placeholder="e.g. Cards"
                          onChange={(e) => updateRow(row.id, { name: e.target.value })}
                        />
                      </Field>
                      <Field label="Topics" hint={index === queues.length - 1 ? TOPICS_HINT : undefined}>
                        <Input
                          dir="auto"
                          value={row.topics}
                          placeholder={row.name.trim() || "Same as the queue name"}
                          onChange={(e) => updateRow(row.id, { topics: e.target.value })}
                        />
                      </Field>
                    </div>
                    {queues.length > 1 && (
                      <IconButton
                        label={`Remove queue ${index + 1}`}
                        icon={X}
                        size="sm"
                        className="mt-6 hover:text-danger"
                        onClick={() => setQueues((rows) => rows.filter((r) => r.id !== row.id))}
                      />
                    )}
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => setQueues((rows) => [...rows, emptyRow()])}>
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Add another queue
                </Button>
              </div>
            </FormSection>

            {corpora.length > 0 && (
              <Field
                label="Copy search settings from"
                required
                hint="Uses the same embedding service and model, so search works the same way. No content or queues are copied."
                error={showErrors && needsSource ? "Choose a knowledge base" : undefined}
              >
                <Select value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
                  {corpora.map((c) => (
                    <option key={c.corpus_id} value={c.corpus_id}>
                      {corpusDisplayName(c)}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createCorpus.isPending}>
              Create knowledge base
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
