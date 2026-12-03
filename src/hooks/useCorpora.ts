import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { apiGet, apiPatch, apiPost } from "@/lib/api-client";
import type {
  CorpusSummary,
  KbQueue,
  KbQueueInput,
  KbQueueUpdate,
  KnowledgeBase,
  KnowledgeBaseCreate,
} from "@/types/api";

export function useCorpora(enabled = true) {
  return useQuery({
    queryKey: ["corpora"],
    queryFn: () => apiGet<CorpusSummary[]>("/api/corpora"),
    enabled,
    staleTime: 60_000,
  });
}

const queuesKey = (corpusId: string | null) => ["corpora", corpusId, "queues"] as const;

export function useCorpusQueues(corpusId: string | null) {
  return useQuery({
    queryKey: queuesKey(corpusId),
    queryFn: () => apiGet<KbQueue[]>(`/api/corpora/${encodeURIComponent(corpusId ?? "")}/queues`),
    enabled: !!corpusId,
  });
}

/** Everything that shows a knowledge base's queues: pickers, agent access, chat, widget editor. */
function invalidateQueueViews(qc: QueryClient) {
  void qc.invalidateQueries({ queryKey: ["accounts"] });
  void qc.invalidateQueries({ queryKey: ["chat-queue-access"] });
  void qc.invalidateQueries({ queryKey: ["agents-queue-summary"] });
  void qc.invalidateQueries({ queryKey: ["agent-queue-access"] });
}

export function useCreateCorpus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: KnowledgeBaseCreate) => apiPost<KnowledgeBase>("/api/corpora", body),
    onSuccess: (created) => {
      qc.setQueryData<CorpusSummary[]>(["corpora"], (old) =>
        old ? [{ corpus_id: created.corpus_id, name: created.name, slug: created.slug }, ...old] : old,
      );
      qc.setQueryData(queuesKey(created.corpus_id), created.queues);
      void qc.invalidateQueries({ queryKey: ["corpora"], exact: true });
    },
  });
}

export function useRenameCorpus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ corpusId, name }: { corpusId: string; name: string }) =>
      apiPatch<KnowledgeBase>(`/api/corpora/${encodeURIComponent(corpusId)}`, { name }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["corpora"], exact: true });
    },
  });
}

export function useAddCorpusQueue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ corpusId, queue }: { corpusId: string; queue: KbQueueInput }) =>
      apiPost<KbQueue[]>(`/api/corpora/${encodeURIComponent(corpusId)}/queues`, queue),
    onSuccess: (queues, { corpusId }) => {
      qc.setQueryData(queuesKey(corpusId), queues);
      invalidateQueueViews(qc);
    },
  });
}

export function useUpdateCorpusQueue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ corpusId, update }: { corpusId: string; update: KbQueueUpdate }) =>
      apiPatch<KbQueue[]>(`/api/corpora/${encodeURIComponent(corpusId)}/queues`, update),
    onSuccess: (queues, { corpusId }) => {
      qc.setQueryData(queuesKey(corpusId), queues);
      invalidateQueueViews(qc);
    },
  });
}
