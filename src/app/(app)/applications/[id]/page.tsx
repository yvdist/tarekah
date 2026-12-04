import { ArrowLeft, ExternalLink, MessagesSquare, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Panel } from "@/components/panel";
import { DetailSkeleton, TextSkeleton } from "@/components/skeletons";
import { buttonVariants } from "@/components/ui/button";
import type { ApplicationStatus } from "@/db/schema/enum-values";
import { CvMatchPanel } from "@/features/applications/components/cv-match-panel";
import { DeleteApplicationButton } from "@/features/applications/components/delete-application-dialog";
import { FollowUpActions } from "@/features/applications/components/follow-up-actions";
import { FollowUpBadge } from "@/features/applications/components/follow-up-badge";
import { StatusSelect } from "@/features/applications/components/status-select";
import { StatusTimeline } from "@/features/applications/components/status-timeline";
import { isFollowUpStatus } from "@/features/applications/follow-up";
import {
  formatDate,
  formatDateTime,
  formatSalary,
} from "@/features/applications/format";
import {
  SOURCE_LABELS,
  WORK_TYPE_LABELS,
} from "@/features/applications/labels";
import { getApplication } from "@/features/applications/queries";
import { ApplicationContacts } from "@/features/contacts/components/application-contacts";
import { getContactsForApplication } from "@/features/contacts/queries";
import { AddInterviewButton } from "@/features/interviews/components/interview-actions";
import { InterviewList } from "@/features/interviews/components/interview-list";
import { getInterviews } from "@/features/interviews/queries";
import { getPracticeOffer } from "@/features/practice/queries";
import { getUserTimeZone } from "@/features/settings/queries";

export const metadata: Metadata = { title: "Detail lamaran" };

export const maxDuration = 60;

export default function ApplicationPage({
  params,
}: PageProps<"/applications/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/applications"
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Semua lamaran
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <ApplicationDetails params={params} />
      </Suspense>
    </div>
  );
}

// params is request-time data, so it is read behind the boundary.
async function ApplicationDetails({
  params,
}: Pick<PageProps<"/applications/[id]">, "params">) {
  const { id } = await params;
  const [application, timeZone] = await Promise.all([
    getApplication(id),
    getUserTimeZone(),
  ]);

  return (
    <>
      <PageHeader
        title={application.position}
        description={
          <Link
            href={`/companies/${application.companyId}`}
            className="underline-offset-4 hover:underline"
          >
            {application.companyName}
          </Link>
        }
        actions={
          <>
            <Suspense fallback={null}>
              <PracticeLink id={application.id} status={application.status} />
            </Suspense>
            <Link
              href={`/applications/${application.id}/edit`}
              className={buttonVariants({ variant: "outline" })}
            >
              <Pencil />
              Edit
            </Link>
            <DeleteApplicationButton
              applicationId={application.id}
              label={`${application.position} di ${application.companyName}`}
            />
          </>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="Informasi">
            <dl className="grid gap-x-6 gap-y-5 text-sm sm:grid-cols-2">
              <Item label="Status">
                <StatusSelect
                  applicationId={application.id}
                  status={application.status}
                />
              </Item>
              <Item label="Tanggal apply">
                <span className="font-figure">
                  {formatDate(application.appliedAt)}
                </span>
              </Item>
              <Item label="Sumber">
                {SOURCE_LABELS[application.source]}
                {application.sourceDetail
                  ? ` (${application.sourceDetail})`
                  : null}
              </Item>
              <Item label="Tipe kerja">
                {application.workType
                  ? WORK_TYPE_LABELS[application.workType]
                  : "—"}
              </Item>
              <Item label="Lokasi">{application.location ?? "—"}</Item>
              <Item label="Gaji">
                {formatSalary(
                  application.salaryMin,
                  application.salaryMax,
                  application.salaryCurrency,
                )}
              </Item>
              <Item label="Link lowongan">
                {application.jobUrl ? (
                  <a
                    href={application.jobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 break-all underline underline-offset-4"
                  >
                    Buka lowongan
                    <ExternalLink className="size-3.5 shrink-0" />
                  </a>
                ) : (
                  "—"
                )}
              </Item>
              <Item label="CV">
                <DocumentLink document={application.cvDocument} />
              </Item>
              <Item label="Cover letter">
                <DocumentLink document={application.coverLetterDocument} />
              </Item>
              <Item label="Follow-up terakhir">
                <div className="flex flex-col items-start gap-2">
                  <span>
                    {application.lastFollowedUpAt
                      ? formatDateTime(application.lastFollowedUpAt)
                      : "—"}
                  </span>
                  <FollowUpBadge followUp={application.followUp} />
                  {isFollowUpStatus(application.status) ? (
                    <FollowUpActions
                      applicationId={application.id}
                      suggestGhosted={application.followUp.suggestGhosted}
                    />
                  ) : null}
                </div>
              </Item>
              <Item label="Terakhir diperbarui">
                {formatDateTime(application.updatedAt)}
              </Item>
            </dl>
          </Panel>

          <Panel title="Catatan">
            {application.notes ? (
              <p className="text-sm whitespace-pre-wrap">{application.notes}</p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Belum ada catatan. Tambahkan lewat tombol Edit.
              </p>
            )}
          </Panel>

          <Panel title="Deskripsi pekerjaan">
            <JobDescription text={application.jobDescription} />
          </Panel>

          <Panel title="Kecocokan CV & lowongan">
            <CvMatchPanel
              applicationId={application.id}
              hasJobDescription={Boolean(application.jobDescription?.trim())}
              cvDocumentId={application.cvDocumentId}
              cvHasContent={Boolean(application.cvDocument?.hasContent)}
              initialAnalysis={application.parsedCvAnalysis}
            />
          </Panel>

          <Panel
            title="Interview"
            action={
              <AddInterviewButton
                applicationId={application.id}
                timeZone={timeZone}
              />
            }
          >
            <Suspense fallback={<TextSkeleton />}>
              <Interviews applicationId={application.id} timeZone={timeZone} />
            </Suspense>
          </Panel>

          <Panel title="Kontak">
            <Suspense fallback={<TextSkeleton />}>
              <Contacts applicationId={application.id} />
            </Suspense>
          </Panel>
        </div>

        {/* Not a Panel: board.spec.ts reaches the list through the heading's
            parent, so the heading stays a direct child of the section. */}
        <section className="flex flex-col gap-5 rounded-lg border bg-card p-5 sm:p-6">
          <h2 className="text-[0.9375rem] font-medium">Riwayat status</h2>
          <StatusTimeline
            events={application.statusEvents}
            timeZone={timeZone}
          />
        </section>
      </div>
    </>
  );
}

// Shown once an interview is on the way. It opens the settings of a
// simulation filled in from this application.
async function PracticeLink({
  id,
  status,
}: {
  id: string;
  status: ApplicationStatus;
}) {
  if (!(await getPracticeOffer({ id, status }))) {
    return null;
  }

  return (
    <Link
      href={`/practice/simulation/new?application=${id}`}
      className={buttonVariants()}
    >
      <MessagesSquare />
      Latihan untuk interview ini
    </Link>
  );
}

async function Interviews({
  applicationId,
  timeZone,
}: {
  applicationId: string;
  timeZone: string;
}) {
  return (
    <InterviewList
      interviews={await getInterviews(applicationId)}
      timeZone={timeZone}
    />
  );
}

async function Contacts({ applicationId }: { applicationId: string }) {
  const { linked, available } = await getContactsForApplication(applicationId);

  return (
    <ApplicationContacts
      applicationId={applicationId}
      linked={linked}
      available={available}
    />
  );
}

// A posting is long; past a few paragraphs it starts folded. <details> needs
// no script, and the open state does not have to survive a reload.
const JOB_DESCRIPTION_FOLD = 600;

function JobDescription({ text }: { text: string | null }) {
  if (!text) {
    return (
      <p className="text-sm text-muted-foreground">
        Belum ada deskripsi pekerjaan. Tempel teks lowongannya lewat tombol
        Edit.
      </p>
    );
  }

  if (text.length <= JOB_DESCRIPTION_FOLD) {
    return <p className="text-sm whitespace-pre-wrap">{text}</p>;
  }

  // The preview sits outside <details> (its body is hidden while closed) and
  // disappears once the full text is open.
  return (
    <div className="group flex flex-col gap-3 text-sm">
      <p
        className="whitespace-pre-wrap text-muted-foreground group-has-[[open]]:hidden"
        aria-hidden
      >
        {text.slice(0, JOB_DESCRIPTION_FOLD).trimEnd()}…
      </p>
      <details>
        <summary className="w-fit cursor-pointer list-none rounded-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
          <span className="group-has-[[open]]:hidden">Lihat selengkapnya</span>
          <span className="hidden group-has-[[open]]:inline">Ciutkan</span>
        </summary>
        <p className="mt-3 whitespace-pre-wrap">{text}</p>
      </details>
    </div>
  );
}

function DocumentLink({
  document,
}: {
  document: { label: string; url: string | null } | null;
}) {
  if (!document) {
    return "—";
  }

  return document.url ? (
    <a
      href={document.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 break-all underline underline-offset-4"
    >
      {document.label}
      <ExternalLink className="size-3.5 shrink-0" />
    </a>
  ) : (
    document.label
  );
}

function Item({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
