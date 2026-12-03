import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Layers, Pencil, Plus } from "lucide-react";
import { useAddCorpusQueue, useCorpora, useCorpusQueues, useRenameCorpus, useUpdateCorpusQueue } from "@/hooks/useCorpora";
import { findCorpusById } from "@/lib/corpus";
import { formatUserError } from "@/lib/errors";
import { formatNumber } from "@/lib/format";
import { EmptyState } from "@/components/data/empty-state";
import { ErrorAlert } from "@/components/shared/ErrorAlert";
import { Badge } from "@/components/ui/badge";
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
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import type { KbQueue } from "@/types/api";
import { formatTopics, parseTopics, TOPICS_HINT } from "./topics";

type Props = {
  /** The knowledge base to manage; null closes the dialog. */
  corpusId: string | null;
  onClose: () => void;
};

/** Rename a knowledge base and add or edit its queues. Every change is saved immediately. */
export function KnowledgeBaseQueuesDialog({ corpusId, onClose }: Props) {
  const open = corpusId != null;
  const { data: corpora = [] } = useCorpora(open);
  const corpus = findCorpusById(corpora, corpusId);
  const queuesQuery = useCorpusQueues(corpusId);
  const queues = useMemo(() => queuesQuery.data ?? [], [queuesQuery.data]);
  const renameCorpus = useRenameCorpus();
  const addQueue = useAddCorpusQueue();
  const updateQueue = useUpdateCorpusQueue();

  const [name, setName] = useState("");
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editTopics, setEditTopics] = useState("");
  const [newName, setNewName] = useState("");
  const [newTopics, setNewTopics] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setEditingKey(null);
    setNewName("");
    setNewTopics("");
    setError(null);
  }, [open, corpusId]);

  const corpusName = corpus?.name;
  useEffect(() => {
    if (open && corpusName != null) setName(corpusName);
  }, [open, corpusName]);

  const nameChanged = !!corpus && name.trim() !== "" && name.trim() !== corpus.name;

  async function handleRename(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!corpusId || !nameChanged || renameCorpus.isPending) return;
    setError(null);
    try {
      const kb = await renameCorpus.mutateAsync({ corpusId, name: name.trim() });
      toast.success("Knowledge base renamed", { description: kb.name });
    } catch (e) {
      setError(formatUserError(e));
    }
  }

  function startEdit(queue: KbQueue) {
    setError(null);
    setEditingKey(queue.key);
    setEditLabel(queue.label);
    setEditTopics(formatTopics(queue.topics));
  }

  async function handleSaveQueue(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!corpusId || !editingKey || updateQueue.isPending) return;
    setError(null);
    try {
      await updateQueue.mutateAsync({
        corpusId,
        update: { key: editingKey, label: editLabel.trim(), topics: parseTopics(editTopics) },
      });
      toast.success("Queue updated", { description: editLabel.trim() });
      setEditingKey(null);
    } catch (e) {
      setError(formatUserError(e));
    }
  }

  async function handleAddQueue(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!corpusId || !newName.trim() || addQueue.isPending) return;
    setError(null);
    try {
      await addQueue.mutateAsync({ corpusId, queue: { name: newName.trim(), topics: parseTopics(newTopics) } });
      toast.success("Queue added", { description: newName.trim() });
      setNewName("");
      setNewTopics("");
    } catch (e) {
      setError(formatUserError(e));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()} size="lg">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Knowledge base</DialogTitle>
          <DialogDescription>
            {corpus ? <bdi className="font-medium text-foreground">{corpus.name}</bdi> : "Loading…"} · Changes are saved
            immediately and apply to every account using this knowledge base.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-6">
          <ErrorAlert message={error} />

          <form onSubmit={(e) => void handleRename(e)} noValidate className="flex items-end gap-2">
            <Field label="Name" className="flex-1">
              <Input dir="auto" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Button type="submit" variant="outline" disabled={!nameChanged} loading={renameCorpus.isPending}>
              Rename
            </Button>
          </form>

          <FormSection
            title="Queues"
            description="A queue's name can change, but its key stays: agents' access, chats and the widget refer to it."
          >
            {queuesQuery.isLoading ? (
              <div className="space-y-2" aria-busy="true">
                {Array.from({ length: 3 }, (_, i) => (
                  <Skeleton key={i} className="h-12 w-full rounded-lg" />
                ))}
              </div>
            ) : queuesQuery.isError ? (
              <ErrorAlert message={formatUserError(queuesQuery.error)} />
            ) : queues.length === 0 ? (
              <EmptyState
                size="sm"
                icon={Layers}
                title="No queues yet"
                className="rounded-lg border border-dashed border-border"
              />
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border" aria-label="Queues">
                {queues.map((queue) =>
                  editingKey === queue.key ? (
                    <li key={queue.key} className="px-3 py-3">
                      <form onSubmit={(e) => void handleSaveQueue(e)} noValidate className="space-y-3">
                        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                          <Field label="Queue name">
                            <Input
                              dir="auto"
                              value={editLabel}
                              maxLength={64}
                              onChange={(e) => setEditLabel(e.target.value)}
                            />
                          </Field>
                          <Field
                            label="Topics"
                            hint={
                              queue.imported_documents > 0
                                ? `Its ${formatNumber(queue.imported_documents)} imported document${queue.imported_documents === 1 ? "" : "s"} stay in this queue.`
                                : undefined
                            }
                          >
                            <Input dir="auto" value={editTopics} onChange={(e) => setEditTopics(e.target.value)} />
                          </Field>
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button type="button" variant="ghost" size="sm" onClick={() => setEditingKey(null)}>
                            Cancel
                          </Button>
                          <Button type="submit" size="sm" disabled={!editLabel.trim()} loading={updateQueue.isPending}>
                            Save queue
                          </Button>
                        </div>
                      </form>
                    </li>
                  ) : (
                    <li key={queue.key} className="flex items-start gap-3 px-3 py-2.5">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className="text-sm font-medium text-foreground">
                          <bdi>{queue.label}</bdi>
                          {queue.label !== queue.key && (
                            <span className="ms-2 font-mono text-xs font-normal text-muted-foreground">
                              key: <bdi>{queue.key}</bdi>
                            </span>
                          )}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {queue.topics.map((topic) => (
                            <Badge key={topic} variant="neutral">
                              <bdi>{topic}</bdi>
                            </Badge>
                          ))}
                          {queue.imported_documents > 0 && (
                            <span className="text-xs text-muted-foreground">
                              + {formatNumber(queue.imported_documents)} imported document
                              {queue.imported_documents === 1 ? "" : "s"}
                            </span>
                          )}
                        </div>
                      </div>
                      <IconButton
                        label={`Edit ${queue.label}`}
                        icon={Pencil}
                        size="sm"
                        onClick={() => startEdit(queue)}
                        disabled={editingKey != null}
                      />
                    </li>
                  ),
                )}
              </ul>
            )}
          </FormSection>

          <FormSection title="Add a queue">
            <form onSubmit={(e) => void handleAddQueue(e)} noValidate className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <Field label="Queue name">
                  <Input
                    dir="auto"
                    value={newName}
                    maxLength={64}
                    placeholder="e.g. Cards"
                    onChange={(e) => setNewName(e.target.value)}
                  />
                </Field>
                <Field label="Topics" hint={TOPICS_HINT}>
                  <Input
                    dir="auto"
                    value={newTopics}
                    placeholder={newName.trim() || "Same as the queue name"}
                    onChange={(e) => setNewTopics(e.target.value)}
                  />
                </Field>
              </div>
              <Button type="submit" variant="outline" size="sm" disabled={!newName.trim()} loading={addQueue.isPending}>
                <Plus aria-hidden="true" className="h-4 w-4" />
                Add queue
              </Button>
            </form>
          </FormSection>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
