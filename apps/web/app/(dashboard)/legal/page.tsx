'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  BookOpen,
  FileCheck,
  Loader2,
  MessageSquare,
  Quote,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {
  contractsApi,
  legalApi,
  projectsApi,
  type ComplianceCheck,
  type EvidenceReference,
  type LegalFinding,
} from '@/lib/api-client';
import { cn } from '@/lib/utils';

type LegalContractOption = {
  id: string;
  contractNumber: string;
  projectName: string;
  contractorName: string;
  ragStatus: string;
  status: string;
};

type Citation = {
  id: string;
  sourceType: string;
  label: string;
  quote?: string | null;
  meta?: string | null;
  relevance?: number | null;
};

const defaultAction =
  'Approve a 30% advance payment and start site mobilization before final change-order approval for C04 Harbor Pump Station.';

const defaultQuestion =
  'Can we proceed with this action under company policy, and what legal risks are still open?';

const severityClass: Record<string, string> = {
  red: 'text-red-300 bg-red-500/10 border-red-500/25',
  yellow: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
  green: 'text-green-300 bg-green-500/10 border-green-500/25',
};

const complianceClass: Record<string, string> = {
  blocked: 'text-red-300 bg-red-500/10 border-red-500/25',
  requires_review: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
  proceed_with_conditions: 'text-cyan-200 bg-cyan-500/10 border-cyan-500/25',
  proceed: 'text-green-300 bg-green-500/10 border-green-500/25',
};

export default function LegalIntelligencePage() {
  const queryClient = useQueryClient();
  const [selectedContractId, setSelectedContractId] = useState('');
  const [selectedPolicyId, setSelectedPolicyId] = useState('');
  const [proposedAction, setProposedAction] = useState(defaultAction);
  const [managerQuestion, setManagerQuestion] = useState(defaultQuestion);

  const { data: contractOptionsData, isLoading: contractsLoading } = useQuery({
    queryKey: ['legal-contract-options'],
    queryFn: async () => {
      const projectsResponse = await projectsApi.list();
      const projects = projectsResponse.data as Array<{ id: string; name: string }>;
      const contractResponses = await Promise.all(
        projects.map(async (project) => {
          const response = await contractsApi.list(project.id);
          return (response.data as any[]).map((contract) => ({
            id: contract.id,
            contractNumber: contract.contractNumber,
            projectName: project.name,
            contractorName: contract.contractorOrg?.name ?? 'Unknown contractor',
            ragStatus: contract.ragStatus,
            status: contract.status,
          }));
        })
      );
      return contractResponses.flat() as LegalContractOption[];
    },
  });

  const contractOptions = contractOptionsData ?? [];

  useEffect(() => {
    if (!selectedContractId && contractOptions.length > 0) {
      setSelectedContractId(contractOptions[0].id);
    }
  }, [contractOptions, selectedContractId]);

  const { data: playbooksData } = useQuery({
    queryKey: ['legal-playbooks'],
    queryFn: () => legalApi.listPlaybooks(),
  });

  const { data: policiesData } = useQuery({
    queryKey: ['legal-policies'],
    queryFn: () => legalApi.listPolicies(),
  });

  const policies = policiesData?.data ?? [];

  useEffect(() => {
    if (!selectedPolicyId && policies.length > 0) {
      setSelectedPolicyId(policies[0].id);
    }
  }, [policies, selectedPolicyId]);

  const { data: legalRecordsData, isLoading: recordsLoading } = useQuery({
    queryKey: ['contract-legal-records', selectedContractId],
    queryFn: () => legalApi.getContractLegalRecords(selectedContractId),
    enabled: Boolean(selectedContractId),
  });

  const legalRecords = legalRecordsData?.data;
  const selectedContract = useMemo(
    () => contractOptions.find((contract) => contract.id === selectedContractId),
    [contractOptions, selectedContractId]
  );

  const runReview = useMutation({
    mutationFn: () => legalApi.runContractReview(selectedContractId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contract-legal-records', selectedContractId] });
    },
  });

  const runCompliance = useMutation({
    mutationFn: () =>
      legalApi.evaluateCompliance({
        contractId: selectedContractId || null,
        policyId: selectedPolicyId || null,
        proposedAction,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contract-legal-records', selectedContractId] });
    },
  });

  const askManager = useMutation({
    mutationFn: () =>
      legalApi.askManagerQuestion({
        contractId: selectedContractId || null,
        question: managerQuestion,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contract-legal-records', selectedContractId] });
    },
  });

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-app-text mb-1">Legal AI</h1>
          <p className="text-sm text-app-text-muted">Contract review, compliance checks, and manager answers</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-lg border border-app-border text-xs font-semibold text-app-text-muted">
            {playbooksData?.data.length ?? 0} playbook
          </span>
          <span className="px-3 py-1 rounded-lg border border-app-border text-xs font-semibold text-app-text-muted">
            {policies.length} policies
          </span>
        </div>
      </div>

      <section className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-6">
        <div className="space-y-4">
          <div className="rounded-lg bg-app-card border border-app-border p-5">
            <div className="flex items-center gap-2 mb-4">
              <Scale className="w-5 h-5 text-accent-cyan" />
              <h2 className="text-base font-bold text-app-text">Review Scope</h2>
            </div>
            <label className="block text-xs font-semibold text-app-text-muted uppercase tracking-wider mb-2">
              Contract
            </label>
            <select
              value={selectedContractId}
              onChange={(event) => setSelectedContractId(event.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-sidebar-alt border border-app-border text-app-text text-sm focus:outline-none focus:border-accent-cyan/50"
              disabled={contractsLoading || contractOptions.length === 0}
            >
              {contractOptions.map((contract) => (
                <option key={contract.id} value={contract.id} className="bg-sidebar-bg">
                  {contract.contractNumber} - {contract.contractorName}
                </option>
              ))}
            </select>
            {selectedContract && (
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-sidebar-alt border border-app-border p-3">
                  <p className="text-app-text-muted mb-1">Project</p>
                  <p className="text-app-text font-semibold">{selectedContract.projectName}</p>
                </div>
                <div className="rounded-lg bg-sidebar-alt border border-app-border p-3">
                  <p className="text-app-text-muted mb-1">RAG</p>
                  <p className="text-app-text font-semibold capitalize">{selectedContract.ragStatus}</p>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-lg bg-app-card border border-app-border p-5">
            <div className="flex items-center gap-2 mb-4">
              <FileCheck className="w-5 h-5 text-accent-cyan" />
              <h2 className="text-base font-bold text-app-text">Policy Pack</h2>
            </div>
            <div className="space-y-3">
              {(playbooksData?.data ?? []).map((playbook) => (
                <div key={playbook.id} className="rounded-lg bg-sidebar-alt border border-app-border p-3">
                  <p className="text-sm font-semibold text-app-text">{playbook.name}</p>
                  <p className="text-xs text-app-text-muted mt-1">Version {playbook.version}</p>
                </div>
              ))}
              {policies.map((policy) => (
                <div key={policy.id} className="rounded-lg bg-sidebar-alt border border-app-border p-3">
                  <p className="text-sm font-semibold text-app-text">{policy.title}</p>
                  <p className="text-xs text-app-text-muted mt-1">{policy.category.replace(/_/g, ' ')}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-lg bg-app-card border border-app-border p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-accent-cyan" />
                <h2 className="text-base font-bold text-app-text">Contract Review</h2>
              </div>
              <button
                onClick={() => runReview.mutate()}
                disabled={!selectedContractId || runReview.isPending}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-accent-cyan text-trust-blue text-sm font-bold hover:brightness-110 disabled:opacity-50"
              >
                {runReview.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileCheck className="w-4 h-4" />}
                Run Review
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <Metric label="Clauses" value={legalRecords?.clauses.length ?? 0} />
              <Metric label="Findings" value={legalRecords?.findings.length ?? 0} />
              <Metric label="Checks" value={legalRecords?.complianceChecks.length ?? 0} />
            </div>
            {recordsLoading ? (
              <LoadingRow />
            ) : (
              <div className="space-y-3">
                {(legalRecords?.findings ?? []).slice(0, 6).map((finding) => (
                  <FindingRow key={finding.id} finding={finding} />
                ))}
                {(legalRecords?.findings.length ?? 0) === 0 && (
                  <EmptyState text="No review findings yet." />
                )}
              </div>
            )}
          </div>

          <div className="rounded-lg bg-app-card border border-app-border p-5">
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck className="w-5 h-5 text-accent-cyan" />
              <h2 className="text-base font-bold text-app-text">Compliance Check</h2>
            </div>
            <div className="space-y-3">
              <select
                value={selectedPolicyId}
                onChange={(event) => setSelectedPolicyId(event.target.value)}
                className="w-full px-3 py-2.5 rounded-lg bg-sidebar-alt border border-app-border text-app-text text-sm focus:outline-none focus:border-accent-cyan/50"
              >
                {policies.map((policy) => (
                  <option key={policy.id} value={policy.id} className="bg-sidebar-bg">
                    {policy.title}
                  </option>
                ))}
              </select>
              <textarea
                value={proposedAction}
                onChange={(event) => setProposedAction(event.target.value)}
                rows={4}
                className="w-full px-3 py-2.5 rounded-lg bg-sidebar-alt border border-app-border text-app-text text-sm focus:outline-none focus:border-accent-cyan/50"
              />
              <button
                onClick={() => runCompliance.mutate()}
                disabled={!proposedAction.trim() || runCompliance.isPending}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-accent-cyan text-trust-blue text-sm font-bold hover:brightness-110 disabled:opacity-50"
              >
                {runCompliance.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                Evaluate
              </button>
              {runCompliance.data?.data.check && <ComplianceResult check={runCompliance.data.data.check} />}
            </div>
          </div>

          <div className="rounded-lg bg-app-card border border-app-border p-5">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="w-5 h-5 text-accent-cyan" />
              <h2 className="text-base font-bold text-app-text">Manager Q&A</h2>
            </div>
            <div className="space-y-3">
              <textarea
                value={managerQuestion}
                onChange={(event) => setManagerQuestion(event.target.value)}
                rows={3}
                className="w-full px-3 py-2.5 rounded-lg bg-sidebar-alt border border-app-border text-app-text text-sm focus:outline-none focus:border-accent-cyan/50"
              />
              <button
                onClick={() => askManager.mutate()}
                disabled={!managerQuestion.trim() || askManager.isPending}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-accent-cyan/40 text-accent-cyan text-sm font-bold hover:bg-accent-cyan/10 disabled:opacity-50"
              >
                {askManager.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageSquare className="w-4 h-4" />}
                Ask
              </button>
              {askManager.data?.data.answer && (
                <div className="rounded-lg bg-sidebar-alt border border-app-border p-4">
                  <p className="text-sm whitespace-pre-line text-app-text">{askManager.data.data.answer.answer}</p>
                  <p className="mt-3 text-xs text-app-text-muted">
                    Confidence {Math.round(askManager.data.data.answer.confidence * 100)}%
                  </p>
                  {askManager.data.data.answer.limitations && (
                    <p className="mt-2 text-xs text-app-text-muted">
                      {askManager.data.data.answer.limitations}
                    </p>
                  )}
                  <CitationList citations={buildEvidenceCitations(askManager.data.data.answer.evidenceReferences)} />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-sidebar-alt border border-app-border p-3">
      <p className="text-xs text-app-text-muted mb-1">{label}</p>
      <p className="text-xl font-bold text-app-text">{value}</p>
    </div>
  );
}

function FindingRow({ finding }: { finding: LegalFinding }) {
  return (
    <div className="rounded-lg bg-sidebar-alt border border-app-border p-4">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className={cn('px-2 py-0.5 rounded-md border text-xs font-bold capitalize', severityClass[finding.severity])}>
          {finding.severity}
        </span>
        {finding.escalationRequired && (
          <span className="px-2 py-0.5 rounded-md border border-red-500/25 bg-red-500/10 text-red-300 text-xs font-bold">
            Escalate
          </span>
        )}
        <span className="text-xs text-app-text-muted">{finding.clause?.title ?? 'Clause finding'}</span>
      </div>
      <p className="text-sm font-semibold text-app-text">{finding.finding}</p>
      <p className="text-sm text-app-text-muted mt-2">{finding.recommendation}</p>
      <CitationList citations={buildFindingCitations(finding)} />
    </div>
  );
}

function ComplianceResult({ check }: { check: ComplianceCheck }) {
  return (
    <div className="rounded-lg bg-sidebar-alt border border-app-border p-4">
      <span className={cn('inline-flex px-2 py-0.5 rounded-md border text-xs font-bold capitalize', complianceClass[check.status])}>
        {check.status.replace(/_/g, ' ')}
      </span>
      <p className="text-sm font-semibold text-app-text mt-3">{check.summary}</p>
      {Array.isArray(check.recommendedActions) && check.recommendedActions.length > 0 && (
        <div className="mt-3 space-y-1">
          {check.recommendedActions.slice(0, 4).map((action, index) => (
            <p key={`${action}-${index}`} className="text-xs text-app-text-muted">
              {String(action)}
            </p>
          ))}
        </div>
      )}
      <CitationList citations={buildComplianceCitations(check)} />
    </div>
  );
}

function CitationList({ citations }: { citations: Citation[] }) {
  const visibleCitations = citations.filter((citation) => citation.label || citation.quote || citation.meta);

  if (visibleCitations.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 border-t border-app-border pt-3">
      <div className="flex items-center gap-1.5 mb-2 text-xs font-bold uppercase tracking-wider text-app-text-muted">
        <Quote className="w-3.5 h-3.5" />
        Citations
      </div>
      <div className="space-y-2">
        {visibleCitations.slice(0, 4).map((citation) => (
          <div key={citation.id} className="rounded-lg border border-app-border bg-app-card/60 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-accent-cyan/25 bg-accent-cyan/10 px-2 py-0.5 text-xs font-bold text-accent-cyan">
                <BookOpen className="w-3 h-3" />
                {formatSourceType(citation.sourceType)}
              </span>
              <span className="text-xs font-semibold text-app-text">{citation.label}</span>
              {citation.meta && <span className="text-xs text-app-text-muted">{citation.meta}</span>}
            </div>
            {citation.quote && (
              <p className="mt-2 text-xs leading-relaxed text-app-text-muted">"{truncate(citation.quote, 360)}"</p>
            )}
            {typeof citation.relevance === 'number' && (
              <p className="mt-2 text-[11px] text-app-text-muted">
                Relevance {Math.round(citation.relevance * 100)}%
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function buildFindingCitations(finding: LegalFinding): Citation[] {
  const citations: Citation[] = [];

  if (finding.clause) {
    citations.push({
      id: `${finding.id}-clause`,
      sourceType: 'contract_clause',
      label: finding.clause.title,
      quote: finding.clause.sourceClause,
      meta: pageNumbersLabel(finding.clause.pageNumbers),
      relevance: finding.clause.confidence,
    });
  }

  if (finding.playbook) {
    citations.push({
      id: `${finding.id}-playbook`,
      sourceType: 'company_playbook',
      label: finding.playbook.name,
      meta: `Version ${finding.playbook.version}`,
    });
  }

  return citations;
}

function buildComplianceCitations(check: ComplianceCheck): Citation[] {
  const citations: Citation[] = [];

  if (check.policy) {
    citations.push({
      id: `${check.id}-policy`,
      sourceType: 'company_policy',
      label: check.policy.title,
      meta: formatSourceType(check.policy.category),
      quote: check.summary,
    });
  }

  check.riskAreas.slice(0, 3).forEach((riskArea, index) => {
    const risk = toRecord(riskArea);
    if (!risk) return;

    citations.push({
      id: `${check.id}-risk-${index}`,
      sourceType: 'policy_rule',
      label: stringifyValue(risk.area) ?? check.policy?.title ?? 'Policy rule',
      meta: stringifyValue(risk.status),
      quote: stringifyValue(risk.reason),
    });
  });

  return citations;
}

function buildEvidenceCitations(references: EvidenceReference[]): Citation[] {
  return references.map((reference) => ({
    id: reference.id,
    sourceType: reference.sourceType,
    label: reference.sourceId,
    quote: reference.quote,
    meta: reference.pageNumber ? `Page ${reference.pageNumber}` : null,
    relevance: reference.relevanceScore,
  }));
}

function toRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function stringifyValue(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return null;
}

function pageNumbersLabel(pageNumbers: number[] | null | undefined): string | null {
  if (!pageNumbers || pageNumbers.length === 0) return null;
  const uniquePages = Array.from(new Set(pageNumbers)).sort((a, b) => a - b);
  return uniquePages.length === 1 ? `Page ${uniquePages[0]}` : `Pages ${uniquePages.join(', ')}`;
}

function formatSourceType(sourceType: string) {
  return sourceType.replace(/_/g, ' ');
}

function truncate(text: string, maxLength: number) {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trim()}...`;
}

function LoadingRow() {
  return (
    <div className="flex items-center gap-2 text-sm text-app-text-muted">
      <Loader2 className="w-4 h-4 animate-spin" />
      Loading legal records
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-lg border border-dashed border-app-border p-6 text-center text-sm text-app-text-muted">
      {text}
    </div>
  );
}
