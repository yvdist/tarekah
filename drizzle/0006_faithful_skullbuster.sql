ALTER TYPE "public"."ai_provider" ADD VALUE 'openrouter';--> statement-breakpoint
ALTER TYPE "public"."ai_provider" ADD VALUE 'groq';--> statement-breakpoint
ALTER TYPE "public"."job_source" ADD VALUE 'wellfound' BEFORE 'referral';--> statement-breakpoint
ALTER TYPE "public"."job_source" ADD VALUE 'mercor' BEFORE 'referral';--> statement-breakpoint
ALTER TYPE "public"."job_source" ADD VALUE 'company_site' BEFORE 'referral';--> statement-breakpoint
ALTER TYPE "public"."job_source" ADD VALUE 'remote_board' BEFORE 'referral';--> statement-breakpoint
ALTER TYPE "public"."practice_interview_type" ADD VALUE 'technical_general' BEFORE 'system_design_light';--> statement-breakpoint
ALTER TYPE "public"."practice_interview_type" ADD VALUE 'system_design' BEFORE 'system_design_light';--> statement-breakpoint
ALTER TYPE "public"."practice_interview_type" ADD VALUE 'case_study' BEFORE 'ai_builder';--> statement-breakpoint
ALTER TYPE "public"."practice_interview_type" ADD VALUE 'cv_deep_dive' BEFORE 'ai_builder';--> statement-breakpoint
ALTER TYPE "public"."practice_level" ADD VALUE 'entry' BEFORE 'mid';--> statement-breakpoint
ALTER TYPE "public"."practice_level" ADD VALUE 'junior' BEFORE 'mid';--> statement-breakpoint
ALTER TYPE "public"."practice_level" ADD VALUE 'lead_staff';--> statement-breakpoint
ALTER TYPE "public"."question_category" ADD VALUE 'technical_frontend' BEFORE 'system_design';--> statement-breakpoint
ALTER TYPE "public"."question_category" ADD VALUE 'product_design' BEFORE 'ai_llm';--> statement-breakpoint
ALTER TYPE "public"."question_category" ADD VALUE 'data_analytics' BEFORE 'ai_llm';--> statement-breakpoint
ALTER TYPE "public"."question_category" ADD VALUE 'general_technical' BEFORE 'ai_llm';--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "content" text;--> statement-breakpoint
ALTER TABLE "practice_sessions" ADD COLUMN "document_id" uuid;--> statement-breakpoint
ALTER TABLE "practice_sessions" ADD COLUMN "target_role" text;--> statement-breakpoint
ALTER TABLE "practice_sessions" ADD COLUMN "focus_topics" text;--> statement-breakpoint
ALTER TABLE "practice_sessions" ADD COLUMN "timed_mode" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "practice_sessions" ADD COLUMN "show_readiness_signal" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "practice_sessions" ADD COLUMN "blueprint" jsonb;--> statement-breakpoint
ALTER TABLE "practice_turns" ADD COLUMN "scratchpad" text;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "time_zone" text;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "onboarding_dismissed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "practice_sessions" ADD CONSTRAINT "practice_sessions_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;