import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_hero_slides_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__hero_slides_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_band_members_character" AS ENUM('lime', 'purple', 'cyan', 'yellow', 'pink');
  CREATE TYPE "public"."enum_band_members_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__band_members_v_version_character" AS ENUM('lime', 'purple', 'cyan', 'yellow', 'pink');
  CREATE TYPE "public"."enum__band_members_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_story_milestones_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__story_milestones_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_live_videos_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__live_videos_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_gallery_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__gallery_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_press_assets_kind" AS ENUM('LOGO', 'COVERAGE');
  CREATE TYPE "public"."enum_press_assets_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__press_assets_v_version_kind" AS ENUM('LOGO', 'COVERAGE');
  CREATE TYPE "public"."enum__press_assets_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_albums_streaming_links_platform" AS ENUM('YouTube', 'Spotify', 'Apple Music', 'YouTube Music', 'Deezer', 'Amazon Music', 'Other');
  CREATE TYPE "public"."enum_albums_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__albums_v_version_streaming_links_platform" AS ENUM('YouTube', 'Spotify', 'Apple Music', 'YouTube Music', 'Deezer', 'Amazon Music', 'Other');
  CREATE TYPE "public"."enum__albums_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_tracks_streaming_links_platform" AS ENUM('YouTube', 'Spotify', 'Apple Music', 'YouTube Music', 'Deezer', 'Amazon Music', 'Other');
  CREATE TYPE "public"."enum_tracks_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__tracks_v_version_streaming_links_platform" AS ENUM('YouTube', 'Spotify', 'Apple Music', 'YouTube Music', 'Deezer', 'Amazon Music', 'Other');
  CREATE TYPE "public"."enum__tracks_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_booking_requests_status" AS ENUM('NEW', 'UNDER_REVIEW', 'TENTATIVE', 'NEGOTIATING', 'CONFIRMED', 'DECLINED', 'CANCELLED', 'COMPLETED');
  CREATE TYPE "public"."enum_booking_requests_event_type" AS ENUM('UNIVERSITY', 'CONCERT', 'FESTIVAL', 'CORPORATE', 'PRIVATE', 'OTHER');
  CREATE TYPE "public"."enum_booking_requests_notification_status" AS ENUM('NOT_SENT', 'NOT_CONFIGURED', 'SENT', 'FAILED');
  CREATE TYPE "public"."enum_concerts_event_status" AS ENUM('SCHEDULED', 'SOLD_OUT', 'POSTPONED', 'CANCELLED', 'COMPLETED');
  CREATE TYPE "public"."enum_concerts_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__concerts_v_version_event_status" AS ENUM('SCHEDULED', 'SOLD_OUT', 'POSTPONED', 'CANCELLED', 'COMPLETED');
  CREATE TYPE "public"."enum__concerts_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_venues_region" AS ENUM('bd', 'abroad');
  CREATE TYPE "public"."enum_venues_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__venues_v_version_region" AS ENUM('bd', 'abroad');
  CREATE TYPE "public"."enum__venues_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_products_artwork" AS ENUM('photo', 'cd', 'tee', 'patch');
  CREATE TYPE "public"."enum_products_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__products_v_version_artwork" AS ENUM('photo', 'cd', 'tee', 'patch');
  CREATE TYPE "public"."enum__products_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_inventory_movements_reason" AS ENUM('INITIAL', 'RESTOCK', 'ORDER', 'ORDER_RELEASED', 'CORRECTION', 'DAMAGED');
  CREATE TYPE "public"."enum_orders_status" AS ENUM('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED');
  CREATE TYPE "public"."enum_orders_payment_status" AS ENUM('UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED');
  CREATE TYPE "public"."enum_orders_payment_method" AS ENUM('COD', 'SSLCOMMERZ');
  CREATE TYPE "public"."enum_orders_customer_zone" AS ENUM('inside', 'outside');
  CREATE TYPE "public"."enum_orders_notification_status" AS ENUM('NOT_SENT', 'NOT_CONFIGURED', 'SENT', 'FAILED');
  CREATE TYPE "public"."enum_payments_method" AS ENUM('COD', 'SSLCOMMERZ');
  CREATE TYPE "public"."enum_payments_status" AS ENUM('UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED');
  CREATE TYPE "public"."enum_subscribers_status" AS ENUM('SUBSCRIBED', 'UNSUBSCRIBED');
  CREATE TYPE "public"."enum_analytics_events_type" AS ENUM('page_view', 'play_start', 'track_listen', 'ticket_click', 'booking_submit', 'product_view', 'add_to_bag', 'order_placed');
  CREATE TYPE "public"."enum_users_role" AS ENUM('OWNER', 'MANAGER', 'CONTENT_EDITOR', 'SHOP_MANAGER');
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'schedulePublish');
  CREATE TYPE "public"."enum_payload_jobs_log_state" AS ENUM('failed', 'succeeded');
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'schedulePublish');
  CREATE TYPE "public"."enum_navigation_items_section" AS ENUM('music', 'tour', 'lineup', 'story', 'live', 'merch', 'booking');
  CREATE TYPE "public"."enum__navigation_v_version_items_section" AS ENUM('music', 'tour', 'lineup', 'story', 'live', 'merch', 'booking');
  CREATE TABLE "hero_slides" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"caption" varchar,
  	"photo_id" integer,
  	"full_photo_id" integer,
  	"wide" boolean DEFAULT false,
  	"focus" varchar DEFAULT '50% 50%',
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_hero_slides_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_hero_slides_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_caption" varchar,
  	"version_photo_id" integer,
  	"version_full_photo_id" integer,
  	"version_wide" boolean DEFAULT false,
  	"version_focus" varchar DEFAULT '50% 50%',
  	"version_order" numeric DEFAULT 0,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__hero_slides_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "band_members" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"role" varchar,
  	"role_bn" varchar,
  	"bio" varchar,
  	"character" "enum_band_members_character",
  	"photo_id" integer,
  	"focus" varchar DEFAULT '50% 50%',
  	"slug" varchar,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_band_members_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_band_members_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_role" varchar,
  	"version_role_bn" varchar,
  	"version_bio" varchar,
  	"version_character" "enum__band_members_v_version_character",
  	"version_photo_id" integer,
  	"version_focus" varchar DEFAULT '50% 50%',
  	"version_slug" varchar,
  	"version_order" numeric DEFAULT 0,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__band_members_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "story_milestones" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"year" numeric,
  	"title" varchar,
  	"title_bn" varchar,
  	"text" varchar,
  	"text_bn" varchar,
  	"big_photo_id" integer,
  	"small_photo_id" integer,
  	"big_focus" varchar DEFAULT '50% 50%',
  	"small_focus" varchar DEFAULT '50% 50%',
  	"small_zoom" numeric,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_story_milestones_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_story_milestones_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_year" numeric,
  	"version_title" varchar,
  	"version_title_bn" varchar,
  	"version_text" varchar,
  	"version_text_bn" varchar,
  	"version_big_photo_id" integer,
  	"version_small_photo_id" integer,
  	"version_big_focus" varchar DEFAULT '50% 50%',
  	"version_small_focus" varchar DEFAULT '50% 50%',
  	"version_small_zoom" numeric,
  	"version_order" numeric DEFAULT 0,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__story_milestones_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "live_videos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"title_bn" varchar,
  	"youtube_id" varchar,
  	"duration" varchar,
  	"photo_id" integer,
  	"slug" varchar,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_live_videos_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_live_videos_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_title_bn" varchar,
  	"version_youtube_id" varchar,
  	"version_duration" varchar,
  	"version_photo_id" integer,
  	"version_slug" varchar,
  	"version_order" numeric DEFAULT 0,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__live_videos_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "gallery" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"caption" varchar,
  	"caption_bn" varchar,
  	"photo_id" integer,
  	"credit" varchar,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_gallery_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_gallery_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_caption" varchar,
  	"version_caption_bn" varchar,
  	"version_photo_id" integer,
  	"version_credit" varchar,
  	"version_order" numeric DEFAULT 0,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__gallery_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "press_assets" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"kind" "enum_press_assets_kind" DEFAULT 'LOGO',
  	"file_id" integer,
  	"publication" varchar,
  	"url" varchar,
  	"published_on" timestamp(3) with time zone,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_press_assets_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_press_assets_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_kind" "enum__press_assets_v_version_kind" DEFAULT 'LOGO',
  	"version_file_id" integer,
  	"version_publication" varchar,
  	"version_url" varchar,
  	"version_published_on" timestamp(3) with time zone,
  	"version_order" numeric DEFAULT 0,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__press_assets_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "albums_streaming_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" "enum_albums_streaming_links_platform",
  	"url" varchar
  );
  
  CREATE TABLE "albums" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"title_bn" varchar,
  	"year" numeric,
  	"note" varchar,
  	"cover_id" integer,
  	"disc_id" integer,
  	"featured" boolean DEFAULT false,
  	"slug" varchar,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_albums_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_albums_v_version_streaming_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"platform" "enum__albums_v_version_streaming_links_platform",
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_albums_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_title_bn" varchar,
  	"version_year" numeric,
  	"version_note" varchar,
  	"version_cover_id" integer,
  	"version_disc_id" integer,
  	"version_featured" boolean DEFAULT false,
  	"version_slug" varchar,
  	"version_order" numeric DEFAULT 0,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__albums_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "tracks_streaming_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" "enum_tracks_streaming_links_platform",
  	"url" varchar
  );
  
  CREATE TABLE "tracks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"title_bn" varchar,
  	"album_id" integer,
  	"duration" varchar,
  	"audio_id" integer,
  	"youtube_id" varchar,
  	"slug" varchar,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_tracks_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_tracks_v_version_streaming_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"platform" "enum__tracks_v_version_streaming_links_platform",
  	"url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_tracks_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_title_bn" varchar,
  	"version_album_id" integer,
  	"version_duration" varchar,
  	"version_audio_id" integer,
  	"version_youtube_id" varchar,
  	"version_slug" varchar,
  	"version_order" numeric DEFAULT 0,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__tracks_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "booking_requests_internal_notes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"note" varchar NOT NULL,
  	"author_id" integer,
  	"written_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "booking_requests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"status" "enum_booking_requests_status" DEFAULT 'NEW' NOT NULL,
  	"follow_up_date" timestamp(3) with time zone,
  	"assigned_to_id" integer,
  	"full_name" varchar NOT NULL,
  	"organization" varchar,
  	"phone" varchar NOT NULL,
  	"email" varchar,
  	"event_type" "enum_booking_requests_event_type",
  	"proposed_date" timestamp(3) with time zone,
  	"alternative_date" timestamp(3) with time zone,
  	"city" varchar NOT NULL,
  	"venue" varchar,
  	"audience" numeric,
  	"budget_range" varchar,
  	"requirements" varchar,
  	"reference" varchar,
  	"organizer_id" integer,
  	"concert_id" integer,
  	"notification_status" "enum_booking_requests_notification_status" DEFAULT 'NOT_SENT',
  	"submission_key" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "concerts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"date" timestamp(3) with time zone,
  	"venue_id" integer,
  	"event_status" "enum_concerts_event_status" DEFAULT 'SCHEDULED',
  	"ticket_url" varchar,
  	"is_public" boolean DEFAULT false,
  	"booking_id" integer,
  	"staff_notes" varchar,
  	"slug" varchar,
  	"order" numeric DEFAULT 0,
  	"is_sample" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_concerts_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_concerts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_date" timestamp(3) with time zone,
  	"version_venue_id" integer,
  	"version_event_status" "enum__concerts_v_version_event_status" DEFAULT 'SCHEDULED',
  	"version_ticket_url" varchar,
  	"version_is_public" boolean DEFAULT false,
  	"version_booking_id" integer,
  	"version_staff_notes" varchar,
  	"version_slug" varchar,
  	"version_order" numeric DEFAULT 0,
  	"version_is_sample" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__concerts_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "venues" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"city" varchar,
  	"city_bn" varchar,
  	"region" "enum_venues_region" DEFAULT 'bd',
  	"address" varchar,
  	"map_url" varchar,
  	"slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_venues_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_venues_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_city" varchar,
  	"version_city_bn" varchar,
  	"version_region" "enum__venues_v_version_region" DEFAULT 'bd',
  	"version_address" varchar,
  	"version_map_url" varchar,
  	"version_slug" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__venues_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "organizer_contacts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"organization" varchar,
  	"phone" varchar,
  	"email" varchar,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "products" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"price" numeric,
  	"category" varchar,
  	"category_bn" varchar,
  	"text" varchar,
  	"details" varchar,
  	"artwork" "enum_products_artwork" DEFAULT 'photo',
  	"slug" varchar,
  	"order" numeric DEFAULT 0,
  	"is_sample" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_products_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "products_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_products_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_price" numeric,
  	"version_category" varchar,
  	"version_category_bn" varchar,
  	"version_text" varchar,
  	"version_details" varchar,
  	"version_artwork" "enum__products_v_version_artwork" DEFAULT 'photo',
  	"version_slug" varchar,
  	"version_order" numeric DEFAULT 0,
  	"version_is_sample" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__products_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_products_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "product_variants" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"product_id" integer NOT NULL,
  	"sku" varchar NOT NULL,
  	"label" varchar,
  	"stock" numeric DEFAULT 0 NOT NULL,
  	"low_stock_at" numeric DEFAULT 5,
  	"active" boolean DEFAULT true,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "inventory_movements" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"variant_id" integer NOT NULL,
  	"change" numeric NOT NULL,
  	"reason" "enum_inventory_movements_reason" DEFAULT 'RESTOCK' NOT NULL,
  	"order_id" integer,
  	"note" varchar,
  	"stock_after" numeric,
  	"by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "orders_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"product_name" varchar NOT NULL,
  	"variant_label" varchar,
  	"sku" varchar NOT NULL,
  	"unit_price" numeric NOT NULL,
  	"quantity" numeric NOT NULL,
  	"line_total" numeric NOT NULL,
  	"product_id" integer,
  	"variant_id" integer
  );
  
  CREATE TABLE "orders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"status" "enum_orders_status" DEFAULT 'PENDING' NOT NULL,
  	"payment_status" "enum_orders_payment_status" DEFAULT 'UNPAID' NOT NULL,
  	"payment_method" "enum_orders_payment_method" NOT NULL,
  	"customer_name" varchar NOT NULL,
  	"customer_phone" varchar NOT NULL,
  	"customer_email" varchar,
  	"customer_address" varchar NOT NULL,
  	"customer_city" varchar NOT NULL,
  	"customer_zone" "enum_orders_customer_zone" NOT NULL,
  	"customer_note" varchar,
  	"subtotal" numeric NOT NULL,
  	"delivery_charge" numeric NOT NULL,
  	"total" numeric NOT NULL,
  	"staff_notes" varchar,
  	"order_number" varchar NOT NULL,
  	"contains_samples" boolean DEFAULT false,
  	"notification_status" "enum_orders_notification_status" DEFAULT 'NOT_SENT',
  	"public_token" varchar NOT NULL,
  	"submission_key" varchar NOT NULL,
  	"stock_released" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"method" "enum_payments_method" NOT NULL,
  	"status" "enum_payments_status" DEFAULT 'UNPAID' NOT NULL,
  	"amount" numeric NOT NULL,
  	"currency" varchar DEFAULT 'BDT' NOT NULL,
  	"transaction_id" varchar NOT NULL,
  	"gateway_reference" varchar,
  	"gateway_result" jsonb,
  	"verified_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "subscribers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL,
  	"status" "enum_subscribers_status" DEFAULT 'SUBSCRIBED' NOT NULL,
  	"consent_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "analytics_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum_analytics_events_type" NOT NULL,
  	"path" varchar,
  	"subject" varchar,
  	"source" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" "enum_users_role" DEFAULT 'CONTENT_EDITOR' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"credit" varchar,
  	"is_private" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumb_url" varchar,
  	"sizes_thumb_width" numeric,
  	"sizes_thumb_height" numeric,
  	"sizes_thumb_mime_type" varchar,
  	"sizes_thumb_filesize" numeric,
  	"sizes_thumb_filename" varchar
  );
  
  CREATE TABLE "rate_limits" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"hits" numeric NOT NULL,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_jobs_log" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"executed_at" timestamp(3) with time zone NOT NULL,
  	"completed_at" timestamp(3) with time zone NOT NULL,
  	"task_slug" "enum_payload_jobs_log_task_slug" NOT NULL,
  	"task_i_d" varchar NOT NULL,
  	"input" jsonb,
  	"output" jsonb,
  	"state" "enum_payload_jobs_log_state" NOT NULL,
  	"error" jsonb
  );
  
  CREATE TABLE "payload_jobs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"input" jsonb,
  	"completed_at" timestamp(3) with time zone,
  	"total_tried" numeric DEFAULT 0,
  	"has_error" boolean DEFAULT false,
  	"error" jsonb,
  	"task_slug" "enum_payload_jobs_task_slug",
  	"queue" varchar DEFAULT 'default',
  	"wait_until" timestamp(3) with time zone,
  	"processing" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"hero_slides_id" integer,
  	"band_members_id" integer,
  	"story_milestones_id" integer,
  	"live_videos_id" integer,
  	"gallery_id" integer,
  	"press_assets_id" integer,
  	"albums_id" integer,
  	"tracks_id" integer,
  	"booking_requests_id" integer,
  	"concerts_id" integer,
  	"venues_id" integer,
  	"organizer_contacts_id" integer,
  	"products_id" integer,
  	"product_variants_id" integer,
  	"inventory_movements_id" integer,
  	"orders_id" integer,
  	"payments_id" integer,
  	"subscribers_id" integer,
  	"analytics_events_id" integer,
  	"users_id" integer,
  	"media_id" integer,
  	"rate_limits_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "hero" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"signs_left" varchar NOT NULL,
  	"signs_middle" varchar NOT NULL,
  	"signs_right" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_hero_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_signs_left" varchar NOT NULL,
  	"version_signs_middle" varchar NOT NULL,
  	"version_signs_right" varchar NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "section_copy" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tour_heading" varchar,
  	"tour_heading_bn" varchar,
  	"tour_sample_note" varchar,
  	"lineup_heading" varchar,
  	"lineup_heading_bn" varchar,
  	"story_heading" varchar,
  	"story_heading_bn" varchar,
  	"live_heading" varchar,
  	"live_heading_bn" varchar,
  	"live_note" varchar,
  	"merch_heading" varchar,
  	"merch_heading_bn" varchar,
  	"booking_heading" varchar,
  	"booking_heading_bn" varchar,
  	"booking_lede" varchar,
  	"footer_motto" varchar,
  	"footer_line" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_section_copy_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_tour_heading" varchar,
  	"version_tour_heading_bn" varchar,
  	"version_tour_sample_note" varchar,
  	"version_lineup_heading" varchar,
  	"version_lineup_heading_bn" varchar,
  	"version_story_heading" varchar,
  	"version_story_heading_bn" varchar,
  	"version_live_heading" varchar,
  	"version_live_heading_bn" varchar,
  	"version_live_note" varchar,
  	"version_merch_heading" varchar,
  	"version_merch_heading_bn" varchar,
  	"version_booking_heading" varchar,
  	"version_booking_heading_bn" varchar,
  	"version_booking_lede" varchar,
  	"version_footer_motto" varchar,
  	"version_footer_line" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "press_kit" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"intro" varchar,
  	"biography" varchar,
  	"biography_bn" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "press_kit_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"tracks_id" integer,
  	"live_videos_id" integer
  );
  
  CREATE TABLE "_press_kit_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_intro" varchar,
  	"version_biography" varchar,
  	"version_biography_bn" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_press_kit_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"tracks_id" integer,
  	"live_videos_id" integer
  );
  
  CREATE TABLE "navigation_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"label_bn" varchar,
  	"section" "enum_navigation_items_section" NOT NULL
  );
  
  CREATE TABLE "navigation" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_navigation_v_version_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"label_bn" varchar,
  	"section" "enum__navigation_v_version_items_section" NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_navigation_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "site_settings_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" varchar NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings_team" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "site_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"allow_indexing" boolean DEFAULT false,
  	"description" varchar NOT NULL,
  	"contact_phone" varchar,
  	"contact_whatsapp" varchar,
  	"contact_email" varchar,
  	"notification_email" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_site_settings_v_version_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"platform" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_settings_v_version_team" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"text" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_settings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_title" varchar NOT NULL,
  	"version_allow_indexing" boolean DEFAULT false,
  	"version_description" varchar NOT NULL,
  	"version_contact_phone" varchar,
  	"version_contact_whatsapp" varchar,
  	"version_contact_email" varchar,
  	"version_notification_email" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "player_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"start_track_id" integer,
  	"autoplay" boolean DEFAULT true,
  	"volume" numeric DEFAULT 0.3 NOT NULL,
  	"song_volume" numeric DEFAULT 1 NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_player_settings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_start_track_id" integer,
  	"version_autoplay" boolean DEFAULT true,
  	"version_volume" numeric DEFAULT 0.3 NOT NULL,
  	"version_song_volume" numeric DEFAULT 1 NOT NULL,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "shop_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"checkout_open" boolean DEFAULT false,
  	"delivery_inside" numeric,
  	"delivery_outside" numeric,
  	"home_city" varchar DEFAULT 'Chattogram',
  	"price_note" varchar,
  	"bag_note" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_shop_settings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_checkout_open" boolean DEFAULT false,
  	"version_delivery_inside" numeric,
  	"version_delivery_outside" numeric,
  	"version_home_city" varchar DEFAULT 'Chattogram',
  	"version_price_note" varchar,
  	"version_bag_note" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "hero_slides" ADD CONSTRAINT "hero_slides_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "hero_slides" ADD CONSTRAINT "hero_slides_full_photo_id_media_id_fk" FOREIGN KEY ("full_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_hero_slides_v" ADD CONSTRAINT "_hero_slides_v_parent_id_hero_slides_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."hero_slides"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_hero_slides_v" ADD CONSTRAINT "_hero_slides_v_version_photo_id_media_id_fk" FOREIGN KEY ("version_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_hero_slides_v" ADD CONSTRAINT "_hero_slides_v_version_full_photo_id_media_id_fk" FOREIGN KEY ("version_full_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "band_members" ADD CONSTRAINT "band_members_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_band_members_v" ADD CONSTRAINT "_band_members_v_parent_id_band_members_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."band_members"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_band_members_v" ADD CONSTRAINT "_band_members_v_version_photo_id_media_id_fk" FOREIGN KEY ("version_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "story_milestones" ADD CONSTRAINT "story_milestones_big_photo_id_media_id_fk" FOREIGN KEY ("big_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "story_milestones" ADD CONSTRAINT "story_milestones_small_photo_id_media_id_fk" FOREIGN KEY ("small_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_story_milestones_v" ADD CONSTRAINT "_story_milestones_v_parent_id_story_milestones_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."story_milestones"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_story_milestones_v" ADD CONSTRAINT "_story_milestones_v_version_big_photo_id_media_id_fk" FOREIGN KEY ("version_big_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_story_milestones_v" ADD CONSTRAINT "_story_milestones_v_version_small_photo_id_media_id_fk" FOREIGN KEY ("version_small_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "live_videos" ADD CONSTRAINT "live_videos_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_live_videos_v" ADD CONSTRAINT "_live_videos_v_parent_id_live_videos_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."live_videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_live_videos_v" ADD CONSTRAINT "_live_videos_v_version_photo_id_media_id_fk" FOREIGN KEY ("version_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "gallery" ADD CONSTRAINT "gallery_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_gallery_v" ADD CONSTRAINT "_gallery_v_parent_id_gallery_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."gallery"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_gallery_v" ADD CONSTRAINT "_gallery_v_version_photo_id_media_id_fk" FOREIGN KEY ("version_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "press_assets" ADD CONSTRAINT "press_assets_file_id_media_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_press_assets_v" ADD CONSTRAINT "_press_assets_v_parent_id_press_assets_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."press_assets"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_press_assets_v" ADD CONSTRAINT "_press_assets_v_version_file_id_media_id_fk" FOREIGN KEY ("version_file_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "albums_streaming_links" ADD CONSTRAINT "albums_streaming_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."albums"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "albums" ADD CONSTRAINT "albums_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "albums" ADD CONSTRAINT "albums_disc_id_media_id_fk" FOREIGN KEY ("disc_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_albums_v_version_streaming_links" ADD CONSTRAINT "_albums_v_version_streaming_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_albums_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_albums_v" ADD CONSTRAINT "_albums_v_parent_id_albums_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."albums"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_albums_v" ADD CONSTRAINT "_albums_v_version_cover_id_media_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_albums_v" ADD CONSTRAINT "_albums_v_version_disc_id_media_id_fk" FOREIGN KEY ("version_disc_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tracks_streaming_links" ADD CONSTRAINT "tracks_streaming_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."tracks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tracks" ADD CONSTRAINT "tracks_album_id_albums_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."albums"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tracks" ADD CONSTRAINT "tracks_audio_id_media_id_fk" FOREIGN KEY ("audio_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tracks_v_version_streaming_links" ADD CONSTRAINT "_tracks_v_version_streaming_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_tracks_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tracks_v" ADD CONSTRAINT "_tracks_v_parent_id_tracks_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tracks"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tracks_v" ADD CONSTRAINT "_tracks_v_version_album_id_albums_id_fk" FOREIGN KEY ("version_album_id") REFERENCES "public"."albums"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tracks_v" ADD CONSTRAINT "_tracks_v_version_audio_id_media_id_fk" FOREIGN KEY ("version_audio_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "booking_requests_internal_notes" ADD CONSTRAINT "booking_requests_internal_notes_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "booking_requests_internal_notes" ADD CONSTRAINT "booking_requests_internal_notes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."booking_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "booking_requests" ADD CONSTRAINT "booking_requests_assigned_to_id_users_id_fk" FOREIGN KEY ("assigned_to_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "booking_requests" ADD CONSTRAINT "booking_requests_organizer_id_organizer_contacts_id_fk" FOREIGN KEY ("organizer_id") REFERENCES "public"."organizer_contacts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "booking_requests" ADD CONSTRAINT "booking_requests_concert_id_concerts_id_fk" FOREIGN KEY ("concert_id") REFERENCES "public"."concerts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "concerts" ADD CONSTRAINT "concerts_venue_id_venues_id_fk" FOREIGN KEY ("venue_id") REFERENCES "public"."venues"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "concerts" ADD CONSTRAINT "concerts_booking_id_booking_requests_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking_requests"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_concerts_v" ADD CONSTRAINT "_concerts_v_parent_id_concerts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."concerts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_concerts_v" ADD CONSTRAINT "_concerts_v_version_venue_id_venues_id_fk" FOREIGN KEY ("version_venue_id") REFERENCES "public"."venues"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_concerts_v" ADD CONSTRAINT "_concerts_v_version_booking_id_booking_requests_id_fk" FOREIGN KEY ("version_booking_id") REFERENCES "public"."booking_requests"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_venues_v" ADD CONSTRAINT "_venues_v_parent_id_venues_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."venues"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products_rels" ADD CONSTRAINT "products_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_rels" ADD CONSTRAINT "products_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v" ADD CONSTRAINT "_products_v_parent_id_products_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_products_v_rels" ADD CONSTRAINT "_products_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_products_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_rels" ADD CONSTRAINT "_products_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_by_id_users_id_fk" FOREIGN KEY ("by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders_items" ADD CONSTRAINT "orders_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders_items" ADD CONSTRAINT "orders_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders_items" ADD CONSTRAINT "orders_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_jobs_log" ADD CONSTRAINT "payload_jobs_log_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payload_jobs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_hero_slides_fk" FOREIGN KEY ("hero_slides_id") REFERENCES "public"."hero_slides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_band_members_fk" FOREIGN KEY ("band_members_id") REFERENCES "public"."band_members"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_story_milestones_fk" FOREIGN KEY ("story_milestones_id") REFERENCES "public"."story_milestones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_live_videos_fk" FOREIGN KEY ("live_videos_id") REFERENCES "public"."live_videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_gallery_fk" FOREIGN KEY ("gallery_id") REFERENCES "public"."gallery"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_press_assets_fk" FOREIGN KEY ("press_assets_id") REFERENCES "public"."press_assets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_albums_fk" FOREIGN KEY ("albums_id") REFERENCES "public"."albums"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tracks_fk" FOREIGN KEY ("tracks_id") REFERENCES "public"."tracks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_booking_requests_fk" FOREIGN KEY ("booking_requests_id") REFERENCES "public"."booking_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_concerts_fk" FOREIGN KEY ("concerts_id") REFERENCES "public"."concerts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_venues_fk" FOREIGN KEY ("venues_id") REFERENCES "public"."venues"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_organizer_contacts_fk" FOREIGN KEY ("organizer_contacts_id") REFERENCES "public"."organizer_contacts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_variants_fk" FOREIGN KEY ("product_variants_id") REFERENCES "public"."product_variants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_inventory_movements_fk" FOREIGN KEY ("inventory_movements_id") REFERENCES "public"."inventory_movements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_orders_fk" FOREIGN KEY ("orders_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payments_fk" FOREIGN KEY ("payments_id") REFERENCES "public"."payments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_subscribers_fk" FOREIGN KEY ("subscribers_id") REFERENCES "public"."subscribers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_analytics_events_fk" FOREIGN KEY ("analytics_events_id") REFERENCES "public"."analytics_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_rate_limits_fk" FOREIGN KEY ("rate_limits_id") REFERENCES "public"."rate_limits"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "press_kit_rels" ADD CONSTRAINT "press_kit_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."press_kit"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "press_kit_rels" ADD CONSTRAINT "press_kit_rels_tracks_fk" FOREIGN KEY ("tracks_id") REFERENCES "public"."tracks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "press_kit_rels" ADD CONSTRAINT "press_kit_rels_live_videos_fk" FOREIGN KEY ("live_videos_id") REFERENCES "public"."live_videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_press_kit_v_rels" ADD CONSTRAINT "_press_kit_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_press_kit_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_press_kit_v_rels" ADD CONSTRAINT "_press_kit_v_rels_tracks_fk" FOREIGN KEY ("tracks_id") REFERENCES "public"."tracks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_press_kit_v_rels" ADD CONSTRAINT "_press_kit_v_rels_live_videos_fk" FOREIGN KEY ("live_videos_id") REFERENCES "public"."live_videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_items" ADD CONSTRAINT "navigation_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_navigation_v_version_items" ADD CONSTRAINT "_navigation_v_version_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_navigation_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_social_links" ADD CONSTRAINT "site_settings_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_team" ADD CONSTRAINT "site_settings_team_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_settings_v_version_social_links" ADD CONSTRAINT "_site_settings_v_version_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_settings_v_version_team" ADD CONSTRAINT "_site_settings_v_version_team_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "player_settings" ADD CONSTRAINT "player_settings_start_track_id_tracks_id_fk" FOREIGN KEY ("start_track_id") REFERENCES "public"."tracks"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_player_settings_v" ADD CONSTRAINT "_player_settings_v_version_start_track_id_tracks_id_fk" FOREIGN KEY ("version_start_track_id") REFERENCES "public"."tracks"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "hero_slides_photo_idx" ON "hero_slides" USING btree ("photo_id");
  CREATE INDEX "hero_slides_full_photo_idx" ON "hero_slides" USING btree ("full_photo_id");
  CREATE INDEX "hero_slides_order_idx" ON "hero_slides" USING btree ("order");
  CREATE INDEX "hero_slides_updated_at_idx" ON "hero_slides" USING btree ("updated_at");
  CREATE INDEX "hero_slides_created_at_idx" ON "hero_slides" USING btree ("created_at");
  CREATE INDEX "hero_slides__status_idx" ON "hero_slides" USING btree ("_status");
  CREATE INDEX "_hero_slides_v_parent_idx" ON "_hero_slides_v" USING btree ("parent_id");
  CREATE INDEX "_hero_slides_v_version_version_photo_idx" ON "_hero_slides_v" USING btree ("version_photo_id");
  CREATE INDEX "_hero_slides_v_version_version_full_photo_idx" ON "_hero_slides_v" USING btree ("version_full_photo_id");
  CREATE INDEX "_hero_slides_v_version_version_order_idx" ON "_hero_slides_v" USING btree ("version_order");
  CREATE INDEX "_hero_slides_v_version_version_updated_at_idx" ON "_hero_slides_v" USING btree ("version_updated_at");
  CREATE INDEX "_hero_slides_v_version_version_created_at_idx" ON "_hero_slides_v" USING btree ("version_created_at");
  CREATE INDEX "_hero_slides_v_version_version__status_idx" ON "_hero_slides_v" USING btree ("version__status");
  CREATE INDEX "_hero_slides_v_created_at_idx" ON "_hero_slides_v" USING btree ("created_at");
  CREATE INDEX "_hero_slides_v_updated_at_idx" ON "_hero_slides_v" USING btree ("updated_at");
  CREATE INDEX "_hero_slides_v_latest_idx" ON "_hero_slides_v" USING btree ("latest");
  CREATE INDEX "band_members_photo_idx" ON "band_members" USING btree ("photo_id");
  CREATE UNIQUE INDEX "band_members_slug_idx" ON "band_members" USING btree ("slug");
  CREATE INDEX "band_members_order_idx" ON "band_members" USING btree ("order");
  CREATE INDEX "band_members_updated_at_idx" ON "band_members" USING btree ("updated_at");
  CREATE INDEX "band_members_created_at_idx" ON "band_members" USING btree ("created_at");
  CREATE INDEX "band_members__status_idx" ON "band_members" USING btree ("_status");
  CREATE INDEX "_band_members_v_parent_idx" ON "_band_members_v" USING btree ("parent_id");
  CREATE INDEX "_band_members_v_version_version_photo_idx" ON "_band_members_v" USING btree ("version_photo_id");
  CREATE INDEX "_band_members_v_version_version_slug_idx" ON "_band_members_v" USING btree ("version_slug");
  CREATE INDEX "_band_members_v_version_version_order_idx" ON "_band_members_v" USING btree ("version_order");
  CREATE INDEX "_band_members_v_version_version_updated_at_idx" ON "_band_members_v" USING btree ("version_updated_at");
  CREATE INDEX "_band_members_v_version_version_created_at_idx" ON "_band_members_v" USING btree ("version_created_at");
  CREATE INDEX "_band_members_v_version_version__status_idx" ON "_band_members_v" USING btree ("version__status");
  CREATE INDEX "_band_members_v_created_at_idx" ON "_band_members_v" USING btree ("created_at");
  CREATE INDEX "_band_members_v_updated_at_idx" ON "_band_members_v" USING btree ("updated_at");
  CREATE INDEX "_band_members_v_latest_idx" ON "_band_members_v" USING btree ("latest");
  CREATE INDEX "story_milestones_big_photo_idx" ON "story_milestones" USING btree ("big_photo_id");
  CREATE INDEX "story_milestones_small_photo_idx" ON "story_milestones" USING btree ("small_photo_id");
  CREATE INDEX "story_milestones_order_idx" ON "story_milestones" USING btree ("order");
  CREATE INDEX "story_milestones_updated_at_idx" ON "story_milestones" USING btree ("updated_at");
  CREATE INDEX "story_milestones_created_at_idx" ON "story_milestones" USING btree ("created_at");
  CREATE INDEX "story_milestones__status_idx" ON "story_milestones" USING btree ("_status");
  CREATE INDEX "_story_milestones_v_parent_idx" ON "_story_milestones_v" USING btree ("parent_id");
  CREATE INDEX "_story_milestones_v_version_version_big_photo_idx" ON "_story_milestones_v" USING btree ("version_big_photo_id");
  CREATE INDEX "_story_milestones_v_version_version_small_photo_idx" ON "_story_milestones_v" USING btree ("version_small_photo_id");
  CREATE INDEX "_story_milestones_v_version_version_order_idx" ON "_story_milestones_v" USING btree ("version_order");
  CREATE INDEX "_story_milestones_v_version_version_updated_at_idx" ON "_story_milestones_v" USING btree ("version_updated_at");
  CREATE INDEX "_story_milestones_v_version_version_created_at_idx" ON "_story_milestones_v" USING btree ("version_created_at");
  CREATE INDEX "_story_milestones_v_version_version__status_idx" ON "_story_milestones_v" USING btree ("version__status");
  CREATE INDEX "_story_milestones_v_created_at_idx" ON "_story_milestones_v" USING btree ("created_at");
  CREATE INDEX "_story_milestones_v_updated_at_idx" ON "_story_milestones_v" USING btree ("updated_at");
  CREATE INDEX "_story_milestones_v_latest_idx" ON "_story_milestones_v" USING btree ("latest");
  CREATE INDEX "live_videos_photo_idx" ON "live_videos" USING btree ("photo_id");
  CREATE UNIQUE INDEX "live_videos_slug_idx" ON "live_videos" USING btree ("slug");
  CREATE INDEX "live_videos_order_idx" ON "live_videos" USING btree ("order");
  CREATE INDEX "live_videos_updated_at_idx" ON "live_videos" USING btree ("updated_at");
  CREATE INDEX "live_videos_created_at_idx" ON "live_videos" USING btree ("created_at");
  CREATE INDEX "live_videos__status_idx" ON "live_videos" USING btree ("_status");
  CREATE INDEX "_live_videos_v_parent_idx" ON "_live_videos_v" USING btree ("parent_id");
  CREATE INDEX "_live_videos_v_version_version_photo_idx" ON "_live_videos_v" USING btree ("version_photo_id");
  CREATE INDEX "_live_videos_v_version_version_slug_idx" ON "_live_videos_v" USING btree ("version_slug");
  CREATE INDEX "_live_videos_v_version_version_order_idx" ON "_live_videos_v" USING btree ("version_order");
  CREATE INDEX "_live_videos_v_version_version_updated_at_idx" ON "_live_videos_v" USING btree ("version_updated_at");
  CREATE INDEX "_live_videos_v_version_version_created_at_idx" ON "_live_videos_v" USING btree ("version_created_at");
  CREATE INDEX "_live_videos_v_version_version__status_idx" ON "_live_videos_v" USING btree ("version__status");
  CREATE INDEX "_live_videos_v_created_at_idx" ON "_live_videos_v" USING btree ("created_at");
  CREATE INDEX "_live_videos_v_updated_at_idx" ON "_live_videos_v" USING btree ("updated_at");
  CREATE INDEX "_live_videos_v_latest_idx" ON "_live_videos_v" USING btree ("latest");
  CREATE INDEX "gallery_photo_idx" ON "gallery" USING btree ("photo_id");
  CREATE INDEX "gallery_order_idx" ON "gallery" USING btree ("order");
  CREATE INDEX "gallery_updated_at_idx" ON "gallery" USING btree ("updated_at");
  CREATE INDEX "gallery_created_at_idx" ON "gallery" USING btree ("created_at");
  CREATE INDEX "gallery__status_idx" ON "gallery" USING btree ("_status");
  CREATE INDEX "_gallery_v_parent_idx" ON "_gallery_v" USING btree ("parent_id");
  CREATE INDEX "_gallery_v_version_version_photo_idx" ON "_gallery_v" USING btree ("version_photo_id");
  CREATE INDEX "_gallery_v_version_version_order_idx" ON "_gallery_v" USING btree ("version_order");
  CREATE INDEX "_gallery_v_version_version_updated_at_idx" ON "_gallery_v" USING btree ("version_updated_at");
  CREATE INDEX "_gallery_v_version_version_created_at_idx" ON "_gallery_v" USING btree ("version_created_at");
  CREATE INDEX "_gallery_v_version_version__status_idx" ON "_gallery_v" USING btree ("version__status");
  CREATE INDEX "_gallery_v_created_at_idx" ON "_gallery_v" USING btree ("created_at");
  CREATE INDEX "_gallery_v_updated_at_idx" ON "_gallery_v" USING btree ("updated_at");
  CREATE INDEX "_gallery_v_latest_idx" ON "_gallery_v" USING btree ("latest");
  CREATE INDEX "press_assets_file_idx" ON "press_assets" USING btree ("file_id");
  CREATE INDEX "press_assets_order_idx" ON "press_assets" USING btree ("order");
  CREATE INDEX "press_assets_updated_at_idx" ON "press_assets" USING btree ("updated_at");
  CREATE INDEX "press_assets_created_at_idx" ON "press_assets" USING btree ("created_at");
  CREATE INDEX "press_assets__status_idx" ON "press_assets" USING btree ("_status");
  CREATE INDEX "_press_assets_v_parent_idx" ON "_press_assets_v" USING btree ("parent_id");
  CREATE INDEX "_press_assets_v_version_version_file_idx" ON "_press_assets_v" USING btree ("version_file_id");
  CREATE INDEX "_press_assets_v_version_version_order_idx" ON "_press_assets_v" USING btree ("version_order");
  CREATE INDEX "_press_assets_v_version_version_updated_at_idx" ON "_press_assets_v" USING btree ("version_updated_at");
  CREATE INDEX "_press_assets_v_version_version_created_at_idx" ON "_press_assets_v" USING btree ("version_created_at");
  CREATE INDEX "_press_assets_v_version_version__status_idx" ON "_press_assets_v" USING btree ("version__status");
  CREATE INDEX "_press_assets_v_created_at_idx" ON "_press_assets_v" USING btree ("created_at");
  CREATE INDEX "_press_assets_v_updated_at_idx" ON "_press_assets_v" USING btree ("updated_at");
  CREATE INDEX "_press_assets_v_latest_idx" ON "_press_assets_v" USING btree ("latest");
  CREATE INDEX "albums_streaming_links_order_idx" ON "albums_streaming_links" USING btree ("_order");
  CREATE INDEX "albums_streaming_links_parent_id_idx" ON "albums_streaming_links" USING btree ("_parent_id");
  CREATE INDEX "albums_cover_idx" ON "albums" USING btree ("cover_id");
  CREATE INDEX "albums_disc_idx" ON "albums" USING btree ("disc_id");
  CREATE UNIQUE INDEX "albums_slug_idx" ON "albums" USING btree ("slug");
  CREATE INDEX "albums_order_idx" ON "albums" USING btree ("order");
  CREATE INDEX "albums_updated_at_idx" ON "albums" USING btree ("updated_at");
  CREATE INDEX "albums_created_at_idx" ON "albums" USING btree ("created_at");
  CREATE INDEX "albums__status_idx" ON "albums" USING btree ("_status");
  CREATE INDEX "_albums_v_version_streaming_links_order_idx" ON "_albums_v_version_streaming_links" USING btree ("_order");
  CREATE INDEX "_albums_v_version_streaming_links_parent_id_idx" ON "_albums_v_version_streaming_links" USING btree ("_parent_id");
  CREATE INDEX "_albums_v_parent_idx" ON "_albums_v" USING btree ("parent_id");
  CREATE INDEX "_albums_v_version_version_cover_idx" ON "_albums_v" USING btree ("version_cover_id");
  CREATE INDEX "_albums_v_version_version_disc_idx" ON "_albums_v" USING btree ("version_disc_id");
  CREATE INDEX "_albums_v_version_version_slug_idx" ON "_albums_v" USING btree ("version_slug");
  CREATE INDEX "_albums_v_version_version_order_idx" ON "_albums_v" USING btree ("version_order");
  CREATE INDEX "_albums_v_version_version_updated_at_idx" ON "_albums_v" USING btree ("version_updated_at");
  CREATE INDEX "_albums_v_version_version_created_at_idx" ON "_albums_v" USING btree ("version_created_at");
  CREATE INDEX "_albums_v_version_version__status_idx" ON "_albums_v" USING btree ("version__status");
  CREATE INDEX "_albums_v_created_at_idx" ON "_albums_v" USING btree ("created_at");
  CREATE INDEX "_albums_v_updated_at_idx" ON "_albums_v" USING btree ("updated_at");
  CREATE INDEX "_albums_v_latest_idx" ON "_albums_v" USING btree ("latest");
  CREATE INDEX "tracks_streaming_links_order_idx" ON "tracks_streaming_links" USING btree ("_order");
  CREATE INDEX "tracks_streaming_links_parent_id_idx" ON "tracks_streaming_links" USING btree ("_parent_id");
  CREATE INDEX "tracks_album_idx" ON "tracks" USING btree ("album_id");
  CREATE INDEX "tracks_audio_idx" ON "tracks" USING btree ("audio_id");
  CREATE UNIQUE INDEX "tracks_slug_idx" ON "tracks" USING btree ("slug");
  CREATE INDEX "tracks_order_idx" ON "tracks" USING btree ("order");
  CREATE INDEX "tracks_updated_at_idx" ON "tracks" USING btree ("updated_at");
  CREATE INDEX "tracks_created_at_idx" ON "tracks" USING btree ("created_at");
  CREATE INDEX "tracks__status_idx" ON "tracks" USING btree ("_status");
  CREATE INDEX "_tracks_v_version_streaming_links_order_idx" ON "_tracks_v_version_streaming_links" USING btree ("_order");
  CREATE INDEX "_tracks_v_version_streaming_links_parent_id_idx" ON "_tracks_v_version_streaming_links" USING btree ("_parent_id");
  CREATE INDEX "_tracks_v_parent_idx" ON "_tracks_v" USING btree ("parent_id");
  CREATE INDEX "_tracks_v_version_version_album_idx" ON "_tracks_v" USING btree ("version_album_id");
  CREATE INDEX "_tracks_v_version_version_audio_idx" ON "_tracks_v" USING btree ("version_audio_id");
  CREATE INDEX "_tracks_v_version_version_slug_idx" ON "_tracks_v" USING btree ("version_slug");
  CREATE INDEX "_tracks_v_version_version_order_idx" ON "_tracks_v" USING btree ("version_order");
  CREATE INDEX "_tracks_v_version_version_updated_at_idx" ON "_tracks_v" USING btree ("version_updated_at");
  CREATE INDEX "_tracks_v_version_version_created_at_idx" ON "_tracks_v" USING btree ("version_created_at");
  CREATE INDEX "_tracks_v_version_version__status_idx" ON "_tracks_v" USING btree ("version__status");
  CREATE INDEX "_tracks_v_created_at_idx" ON "_tracks_v" USING btree ("created_at");
  CREATE INDEX "_tracks_v_updated_at_idx" ON "_tracks_v" USING btree ("updated_at");
  CREATE INDEX "_tracks_v_latest_idx" ON "_tracks_v" USING btree ("latest");
  CREATE INDEX "booking_requests_internal_notes_order_idx" ON "booking_requests_internal_notes" USING btree ("_order");
  CREATE INDEX "booking_requests_internal_notes_parent_id_idx" ON "booking_requests_internal_notes" USING btree ("_parent_id");
  CREATE INDEX "booking_requests_internal_notes_author_idx" ON "booking_requests_internal_notes" USING btree ("author_id");
  CREATE INDEX "booking_requests_status_idx" ON "booking_requests" USING btree ("status");
  CREATE INDEX "booking_requests_follow_up_date_idx" ON "booking_requests" USING btree ("follow_up_date");
  CREATE INDEX "booking_requests_assigned_to_idx" ON "booking_requests" USING btree ("assigned_to_id");
  CREATE INDEX "booking_requests_proposed_date_idx" ON "booking_requests" USING btree ("proposed_date");
  CREATE UNIQUE INDEX "booking_requests_reference_idx" ON "booking_requests" USING btree ("reference");
  CREATE INDEX "booking_requests_organizer_idx" ON "booking_requests" USING btree ("organizer_id");
  CREATE INDEX "booking_requests_concert_idx" ON "booking_requests" USING btree ("concert_id");
  CREATE UNIQUE INDEX "booking_requests_submission_key_idx" ON "booking_requests" USING btree ("submission_key");
  CREATE INDEX "booking_requests_updated_at_idx" ON "booking_requests" USING btree ("updated_at");
  CREATE INDEX "booking_requests_created_at_idx" ON "booking_requests" USING btree ("created_at");
  CREATE INDEX "concerts_date_idx" ON "concerts" USING btree ("date");
  CREATE INDEX "concerts_venue_idx" ON "concerts" USING btree ("venue_id");
  CREATE INDEX "concerts_is_public_idx" ON "concerts" USING btree ("is_public");
  CREATE INDEX "concerts_booking_idx" ON "concerts" USING btree ("booking_id");
  CREATE UNIQUE INDEX "concerts_slug_idx" ON "concerts" USING btree ("slug");
  CREATE INDEX "concerts_order_idx" ON "concerts" USING btree ("order");
  CREATE INDEX "concerts_is_sample_idx" ON "concerts" USING btree ("is_sample");
  CREATE INDEX "concerts_updated_at_idx" ON "concerts" USING btree ("updated_at");
  CREATE INDEX "concerts_created_at_idx" ON "concerts" USING btree ("created_at");
  CREATE INDEX "concerts__status_idx" ON "concerts" USING btree ("_status");
  CREATE INDEX "_concerts_v_parent_idx" ON "_concerts_v" USING btree ("parent_id");
  CREATE INDEX "_concerts_v_version_version_date_idx" ON "_concerts_v" USING btree ("version_date");
  CREATE INDEX "_concerts_v_version_version_venue_idx" ON "_concerts_v" USING btree ("version_venue_id");
  CREATE INDEX "_concerts_v_version_version_is_public_idx" ON "_concerts_v" USING btree ("version_is_public");
  CREATE INDEX "_concerts_v_version_version_booking_idx" ON "_concerts_v" USING btree ("version_booking_id");
  CREATE INDEX "_concerts_v_version_version_slug_idx" ON "_concerts_v" USING btree ("version_slug");
  CREATE INDEX "_concerts_v_version_version_order_idx" ON "_concerts_v" USING btree ("version_order");
  CREATE INDEX "_concerts_v_version_version_is_sample_idx" ON "_concerts_v" USING btree ("version_is_sample");
  CREATE INDEX "_concerts_v_version_version_updated_at_idx" ON "_concerts_v" USING btree ("version_updated_at");
  CREATE INDEX "_concerts_v_version_version_created_at_idx" ON "_concerts_v" USING btree ("version_created_at");
  CREATE INDEX "_concerts_v_version_version__status_idx" ON "_concerts_v" USING btree ("version__status");
  CREATE INDEX "_concerts_v_created_at_idx" ON "_concerts_v" USING btree ("created_at");
  CREATE INDEX "_concerts_v_updated_at_idx" ON "_concerts_v" USING btree ("updated_at");
  CREATE INDEX "_concerts_v_latest_idx" ON "_concerts_v" USING btree ("latest");
  CREATE UNIQUE INDEX "venues_slug_idx" ON "venues" USING btree ("slug");
  CREATE INDEX "venues_updated_at_idx" ON "venues" USING btree ("updated_at");
  CREATE INDEX "venues_created_at_idx" ON "venues" USING btree ("created_at");
  CREATE INDEX "venues__status_idx" ON "venues" USING btree ("_status");
  CREATE INDEX "_venues_v_parent_idx" ON "_venues_v" USING btree ("parent_id");
  CREATE INDEX "_venues_v_version_version_slug_idx" ON "_venues_v" USING btree ("version_slug");
  CREATE INDEX "_venues_v_version_version_updated_at_idx" ON "_venues_v" USING btree ("version_updated_at");
  CREATE INDEX "_venues_v_version_version_created_at_idx" ON "_venues_v" USING btree ("version_created_at");
  CREATE INDEX "_venues_v_version_version__status_idx" ON "_venues_v" USING btree ("version__status");
  CREATE INDEX "_venues_v_created_at_idx" ON "_venues_v" USING btree ("created_at");
  CREATE INDEX "_venues_v_updated_at_idx" ON "_venues_v" USING btree ("updated_at");
  CREATE INDEX "_venues_v_latest_idx" ON "_venues_v" USING btree ("latest");
  CREATE INDEX "organizer_contacts_phone_idx" ON "organizer_contacts" USING btree ("phone");
  CREATE INDEX "organizer_contacts_updated_at_idx" ON "organizer_contacts" USING btree ("updated_at");
  CREATE INDEX "organizer_contacts_created_at_idx" ON "organizer_contacts" USING btree ("created_at");
  CREATE UNIQUE INDEX "products_slug_idx" ON "products" USING btree ("slug");
  CREATE INDEX "products_order_idx" ON "products" USING btree ("order");
  CREATE INDEX "products_is_sample_idx" ON "products" USING btree ("is_sample");
  CREATE INDEX "products_updated_at_idx" ON "products" USING btree ("updated_at");
  CREATE INDEX "products_created_at_idx" ON "products" USING btree ("created_at");
  CREATE INDEX "products__status_idx" ON "products" USING btree ("_status");
  CREATE INDEX "products_rels_order_idx" ON "products_rels" USING btree ("order");
  CREATE INDEX "products_rels_parent_idx" ON "products_rels" USING btree ("parent_id");
  CREATE INDEX "products_rels_path_idx" ON "products_rels" USING btree ("path");
  CREATE INDEX "products_rels_media_id_idx" ON "products_rels" USING btree ("media_id");
  CREATE INDEX "_products_v_parent_idx" ON "_products_v" USING btree ("parent_id");
  CREATE INDEX "_products_v_version_version_slug_idx" ON "_products_v" USING btree ("version_slug");
  CREATE INDEX "_products_v_version_version_order_idx" ON "_products_v" USING btree ("version_order");
  CREATE INDEX "_products_v_version_version_is_sample_idx" ON "_products_v" USING btree ("version_is_sample");
  CREATE INDEX "_products_v_version_version_updated_at_idx" ON "_products_v" USING btree ("version_updated_at");
  CREATE INDEX "_products_v_version_version_created_at_idx" ON "_products_v" USING btree ("version_created_at");
  CREATE INDEX "_products_v_version_version__status_idx" ON "_products_v" USING btree ("version__status");
  CREATE INDEX "_products_v_created_at_idx" ON "_products_v" USING btree ("created_at");
  CREATE INDEX "_products_v_updated_at_idx" ON "_products_v" USING btree ("updated_at");
  CREATE INDEX "_products_v_latest_idx" ON "_products_v" USING btree ("latest");
  CREATE INDEX "_products_v_rels_order_idx" ON "_products_v_rels" USING btree ("order");
  CREATE INDEX "_products_v_rels_parent_idx" ON "_products_v_rels" USING btree ("parent_id");
  CREATE INDEX "_products_v_rels_path_idx" ON "_products_v_rels" USING btree ("path");
  CREATE INDEX "_products_v_rels_media_id_idx" ON "_products_v_rels" USING btree ("media_id");
  CREATE INDEX "product_variants_product_idx" ON "product_variants" USING btree ("product_id");
  CREATE UNIQUE INDEX "product_variants_sku_idx" ON "product_variants" USING btree ("sku");
  CREATE INDEX "product_variants_order_idx" ON "product_variants" USING btree ("order");
  CREATE INDEX "product_variants_updated_at_idx" ON "product_variants" USING btree ("updated_at");
  CREATE INDEX "product_variants_created_at_idx" ON "product_variants" USING btree ("created_at");
  CREATE INDEX "inventory_movements_variant_idx" ON "inventory_movements" USING btree ("variant_id");
  CREATE INDEX "inventory_movements_order_idx" ON "inventory_movements" USING btree ("order_id");
  CREATE INDEX "inventory_movements_by_idx" ON "inventory_movements" USING btree ("by_id");
  CREATE INDEX "inventory_movements_updated_at_idx" ON "inventory_movements" USING btree ("updated_at");
  CREATE INDEX "inventory_movements_created_at_idx" ON "inventory_movements" USING btree ("created_at");
  CREATE INDEX "orders_items_order_idx" ON "orders_items" USING btree ("_order");
  CREATE INDEX "orders_items_parent_id_idx" ON "orders_items" USING btree ("_parent_id");
  CREATE INDEX "orders_items_product_idx" ON "orders_items" USING btree ("product_id");
  CREATE INDEX "orders_items_variant_idx" ON "orders_items" USING btree ("variant_id");
  CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status");
  CREATE INDEX "orders_payment_status_idx" ON "orders" USING btree ("payment_status");
  CREATE UNIQUE INDEX "orders_order_number_idx" ON "orders" USING btree ("order_number");
  CREATE UNIQUE INDEX "orders_public_token_idx" ON "orders" USING btree ("public_token");
  CREATE UNIQUE INDEX "orders_submission_key_idx" ON "orders" USING btree ("submission_key");
  CREATE INDEX "orders_updated_at_idx" ON "orders" USING btree ("updated_at");
  CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");
  CREATE INDEX "payments_order_idx" ON "payments" USING btree ("order_id");
  CREATE UNIQUE INDEX "payments_transaction_id_idx" ON "payments" USING btree ("transaction_id");
  CREATE INDEX "payments_updated_at_idx" ON "payments" USING btree ("updated_at");
  CREATE INDEX "payments_created_at_idx" ON "payments" USING btree ("created_at");
  CREATE UNIQUE INDEX "subscribers_email_idx" ON "subscribers" USING btree ("email");
  CREATE INDEX "subscribers_updated_at_idx" ON "subscribers" USING btree ("updated_at");
  CREATE INDEX "subscribers_created_at_idx" ON "subscribers" USING btree ("created_at");
  CREATE INDEX "analytics_events_type_idx" ON "analytics_events" USING btree ("type");
  CREATE INDEX "analytics_events_subject_idx" ON "analytics_events" USING btree ("subject");
  CREATE INDEX "analytics_events_updated_at_idx" ON "analytics_events" USING btree ("updated_at");
  CREATE INDEX "analytics_events_created_at_idx" ON "analytics_events" USING btree ("created_at");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "media_is_private_idx" ON "media" USING btree ("is_private");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumb_sizes_thumb_filename_idx" ON "media" USING btree ("sizes_thumb_filename");
  CREATE UNIQUE INDEX "rate_limits_key_idx" ON "rate_limits" USING btree ("key");
  CREATE INDEX "rate_limits_expires_at_idx" ON "rate_limits" USING btree ("expires_at");
  CREATE INDEX "rate_limits_updated_at_idx" ON "rate_limits" USING btree ("updated_at");
  CREATE INDEX "rate_limits_created_at_idx" ON "rate_limits" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_jobs_log_order_idx" ON "payload_jobs_log" USING btree ("_order");
  CREATE INDEX "payload_jobs_log_parent_id_idx" ON "payload_jobs_log" USING btree ("_parent_id");
  CREATE INDEX "payload_jobs_completed_at_idx" ON "payload_jobs" USING btree ("completed_at");
  CREATE INDEX "payload_jobs_total_tried_idx" ON "payload_jobs" USING btree ("total_tried");
  CREATE INDEX "payload_jobs_has_error_idx" ON "payload_jobs" USING btree ("has_error");
  CREATE INDEX "payload_jobs_task_slug_idx" ON "payload_jobs" USING btree ("task_slug");
  CREATE INDEX "payload_jobs_queue_idx" ON "payload_jobs" USING btree ("queue");
  CREATE INDEX "payload_jobs_wait_until_idx" ON "payload_jobs" USING btree ("wait_until");
  CREATE INDEX "payload_jobs_processing_idx" ON "payload_jobs" USING btree ("processing");
  CREATE INDEX "payload_jobs_updated_at_idx" ON "payload_jobs" USING btree ("updated_at");
  CREATE INDEX "payload_jobs_created_at_idx" ON "payload_jobs" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_hero_slides_id_idx" ON "payload_locked_documents_rels" USING btree ("hero_slides_id");
  CREATE INDEX "payload_locked_documents_rels_band_members_id_idx" ON "payload_locked_documents_rels" USING btree ("band_members_id");
  CREATE INDEX "payload_locked_documents_rels_story_milestones_id_idx" ON "payload_locked_documents_rels" USING btree ("story_milestones_id");
  CREATE INDEX "payload_locked_documents_rels_live_videos_id_idx" ON "payload_locked_documents_rels" USING btree ("live_videos_id");
  CREATE INDEX "payload_locked_documents_rels_gallery_id_idx" ON "payload_locked_documents_rels" USING btree ("gallery_id");
  CREATE INDEX "payload_locked_documents_rels_press_assets_id_idx" ON "payload_locked_documents_rels" USING btree ("press_assets_id");
  CREATE INDEX "payload_locked_documents_rels_albums_id_idx" ON "payload_locked_documents_rels" USING btree ("albums_id");
  CREATE INDEX "payload_locked_documents_rels_tracks_id_idx" ON "payload_locked_documents_rels" USING btree ("tracks_id");
  CREATE INDEX "payload_locked_documents_rels_booking_requests_id_idx" ON "payload_locked_documents_rels" USING btree ("booking_requests_id");
  CREATE INDEX "payload_locked_documents_rels_concerts_id_idx" ON "payload_locked_documents_rels" USING btree ("concerts_id");
  CREATE INDEX "payload_locked_documents_rels_venues_id_idx" ON "payload_locked_documents_rels" USING btree ("venues_id");
  CREATE INDEX "payload_locked_documents_rels_organizer_contacts_id_idx" ON "payload_locked_documents_rels" USING btree ("organizer_contacts_id");
  CREATE INDEX "payload_locked_documents_rels_products_id_idx" ON "payload_locked_documents_rels" USING btree ("products_id");
  CREATE INDEX "payload_locked_documents_rels_product_variants_id_idx" ON "payload_locked_documents_rels" USING btree ("product_variants_id");
  CREATE INDEX "payload_locked_documents_rels_inventory_movements_id_idx" ON "payload_locked_documents_rels" USING btree ("inventory_movements_id");
  CREATE INDEX "payload_locked_documents_rels_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("orders_id");
  CREATE INDEX "payload_locked_documents_rels_payments_id_idx" ON "payload_locked_documents_rels" USING btree ("payments_id");
  CREATE INDEX "payload_locked_documents_rels_subscribers_id_idx" ON "payload_locked_documents_rels" USING btree ("subscribers_id");
  CREATE INDEX "payload_locked_documents_rels_analytics_events_id_idx" ON "payload_locked_documents_rels" USING btree ("analytics_events_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_rate_limits_id_idx" ON "payload_locked_documents_rels" USING btree ("rate_limits_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "_hero_v_created_at_idx" ON "_hero_v" USING btree ("created_at");
  CREATE INDEX "_hero_v_updated_at_idx" ON "_hero_v" USING btree ("updated_at");
  CREATE INDEX "_section_copy_v_created_at_idx" ON "_section_copy_v" USING btree ("created_at");
  CREATE INDEX "_section_copy_v_updated_at_idx" ON "_section_copy_v" USING btree ("updated_at");
  CREATE INDEX "press_kit_rels_order_idx" ON "press_kit_rels" USING btree ("order");
  CREATE INDEX "press_kit_rels_parent_idx" ON "press_kit_rels" USING btree ("parent_id");
  CREATE INDEX "press_kit_rels_path_idx" ON "press_kit_rels" USING btree ("path");
  CREATE INDEX "press_kit_rels_tracks_id_idx" ON "press_kit_rels" USING btree ("tracks_id");
  CREATE INDEX "press_kit_rels_live_videos_id_idx" ON "press_kit_rels" USING btree ("live_videos_id");
  CREATE INDEX "_press_kit_v_created_at_idx" ON "_press_kit_v" USING btree ("created_at");
  CREATE INDEX "_press_kit_v_updated_at_idx" ON "_press_kit_v" USING btree ("updated_at");
  CREATE INDEX "_press_kit_v_rels_order_idx" ON "_press_kit_v_rels" USING btree ("order");
  CREATE INDEX "_press_kit_v_rels_parent_idx" ON "_press_kit_v_rels" USING btree ("parent_id");
  CREATE INDEX "_press_kit_v_rels_path_idx" ON "_press_kit_v_rels" USING btree ("path");
  CREATE INDEX "_press_kit_v_rels_tracks_id_idx" ON "_press_kit_v_rels" USING btree ("tracks_id");
  CREATE INDEX "_press_kit_v_rels_live_videos_id_idx" ON "_press_kit_v_rels" USING btree ("live_videos_id");
  CREATE INDEX "navigation_items_order_idx" ON "navigation_items" USING btree ("_order");
  CREATE INDEX "navigation_items_parent_id_idx" ON "navigation_items" USING btree ("_parent_id");
  CREATE INDEX "_navigation_v_version_items_order_idx" ON "_navigation_v_version_items" USING btree ("_order");
  CREATE INDEX "_navigation_v_version_items_parent_id_idx" ON "_navigation_v_version_items" USING btree ("_parent_id");
  CREATE INDEX "_navigation_v_created_at_idx" ON "_navigation_v" USING btree ("created_at");
  CREATE INDEX "_navigation_v_updated_at_idx" ON "_navigation_v" USING btree ("updated_at");
  CREATE INDEX "site_settings_social_links_order_idx" ON "site_settings_social_links" USING btree ("_order");
  CREATE INDEX "site_settings_social_links_parent_id_idx" ON "site_settings_social_links" USING btree ("_parent_id");
  CREATE INDEX "site_settings_team_order_idx" ON "site_settings_team" USING btree ("_order");
  CREATE INDEX "site_settings_team_parent_id_idx" ON "site_settings_team" USING btree ("_parent_id");
  CREATE INDEX "_site_settings_v_version_social_links_order_idx" ON "_site_settings_v_version_social_links" USING btree ("_order");
  CREATE INDEX "_site_settings_v_version_social_links_parent_id_idx" ON "_site_settings_v_version_social_links" USING btree ("_parent_id");
  CREATE INDEX "_site_settings_v_version_team_order_idx" ON "_site_settings_v_version_team" USING btree ("_order");
  CREATE INDEX "_site_settings_v_version_team_parent_id_idx" ON "_site_settings_v_version_team" USING btree ("_parent_id");
  CREATE INDEX "_site_settings_v_created_at_idx" ON "_site_settings_v" USING btree ("created_at");
  CREATE INDEX "_site_settings_v_updated_at_idx" ON "_site_settings_v" USING btree ("updated_at");
  CREATE INDEX "player_settings_start_track_idx" ON "player_settings" USING btree ("start_track_id");
  CREATE INDEX "_player_settings_v_version_version_start_track_idx" ON "_player_settings_v" USING btree ("version_start_track_id");
  CREATE INDEX "_player_settings_v_created_at_idx" ON "_player_settings_v" USING btree ("created_at");
  CREATE INDEX "_player_settings_v_updated_at_idx" ON "_player_settings_v" USING btree ("updated_at");
  CREATE INDEX "_shop_settings_v_created_at_idx" ON "_shop_settings_v" USING btree ("created_at");
  CREATE INDEX "_shop_settings_v_updated_at_idx" ON "_shop_settings_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "hero_slides" CASCADE;
  DROP TABLE "_hero_slides_v" CASCADE;
  DROP TABLE "band_members" CASCADE;
  DROP TABLE "_band_members_v" CASCADE;
  DROP TABLE "story_milestones" CASCADE;
  DROP TABLE "_story_milestones_v" CASCADE;
  DROP TABLE "live_videos" CASCADE;
  DROP TABLE "_live_videos_v" CASCADE;
  DROP TABLE "gallery" CASCADE;
  DROP TABLE "_gallery_v" CASCADE;
  DROP TABLE "press_assets" CASCADE;
  DROP TABLE "_press_assets_v" CASCADE;
  DROP TABLE "albums_streaming_links" CASCADE;
  DROP TABLE "albums" CASCADE;
  DROP TABLE "_albums_v_version_streaming_links" CASCADE;
  DROP TABLE "_albums_v" CASCADE;
  DROP TABLE "tracks_streaming_links" CASCADE;
  DROP TABLE "tracks" CASCADE;
  DROP TABLE "_tracks_v_version_streaming_links" CASCADE;
  DROP TABLE "_tracks_v" CASCADE;
  DROP TABLE "booking_requests_internal_notes" CASCADE;
  DROP TABLE "booking_requests" CASCADE;
  DROP TABLE "concerts" CASCADE;
  DROP TABLE "_concerts_v" CASCADE;
  DROP TABLE "venues" CASCADE;
  DROP TABLE "_venues_v" CASCADE;
  DROP TABLE "organizer_contacts" CASCADE;
  DROP TABLE "products" CASCADE;
  DROP TABLE "products_rels" CASCADE;
  DROP TABLE "_products_v" CASCADE;
  DROP TABLE "_products_v_rels" CASCADE;
  DROP TABLE "product_variants" CASCADE;
  DROP TABLE "inventory_movements" CASCADE;
  DROP TABLE "orders_items" CASCADE;
  DROP TABLE "orders" CASCADE;
  DROP TABLE "payments" CASCADE;
  DROP TABLE "subscribers" CASCADE;
  DROP TABLE "analytics_events" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "rate_limits" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_jobs_log" CASCADE;
  DROP TABLE "payload_jobs" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "hero" CASCADE;
  DROP TABLE "_hero_v" CASCADE;
  DROP TABLE "section_copy" CASCADE;
  DROP TABLE "_section_copy_v" CASCADE;
  DROP TABLE "press_kit" CASCADE;
  DROP TABLE "press_kit_rels" CASCADE;
  DROP TABLE "_press_kit_v" CASCADE;
  DROP TABLE "_press_kit_v_rels" CASCADE;
  DROP TABLE "navigation_items" CASCADE;
  DROP TABLE "navigation" CASCADE;
  DROP TABLE "_navigation_v_version_items" CASCADE;
  DROP TABLE "_navigation_v" CASCADE;
  DROP TABLE "site_settings_social_links" CASCADE;
  DROP TABLE "site_settings_team" CASCADE;
  DROP TABLE "site_settings" CASCADE;
  DROP TABLE "_site_settings_v_version_social_links" CASCADE;
  DROP TABLE "_site_settings_v_version_team" CASCADE;
  DROP TABLE "_site_settings_v" CASCADE;
  DROP TABLE "player_settings" CASCADE;
  DROP TABLE "_player_settings_v" CASCADE;
  DROP TABLE "shop_settings" CASCADE;
  DROP TABLE "_shop_settings_v" CASCADE;
  DROP TYPE "public"."enum_hero_slides_status";
  DROP TYPE "public"."enum__hero_slides_v_version_status";
  DROP TYPE "public"."enum_band_members_character";
  DROP TYPE "public"."enum_band_members_status";
  DROP TYPE "public"."enum__band_members_v_version_character";
  DROP TYPE "public"."enum__band_members_v_version_status";
  DROP TYPE "public"."enum_story_milestones_status";
  DROP TYPE "public"."enum__story_milestones_v_version_status";
  DROP TYPE "public"."enum_live_videos_status";
  DROP TYPE "public"."enum__live_videos_v_version_status";
  DROP TYPE "public"."enum_gallery_status";
  DROP TYPE "public"."enum__gallery_v_version_status";
  DROP TYPE "public"."enum_press_assets_kind";
  DROP TYPE "public"."enum_press_assets_status";
  DROP TYPE "public"."enum__press_assets_v_version_kind";
  DROP TYPE "public"."enum__press_assets_v_version_status";
  DROP TYPE "public"."enum_albums_streaming_links_platform";
  DROP TYPE "public"."enum_albums_status";
  DROP TYPE "public"."enum__albums_v_version_streaming_links_platform";
  DROP TYPE "public"."enum__albums_v_version_status";
  DROP TYPE "public"."enum_tracks_streaming_links_platform";
  DROP TYPE "public"."enum_tracks_status";
  DROP TYPE "public"."enum__tracks_v_version_streaming_links_platform";
  DROP TYPE "public"."enum__tracks_v_version_status";
  DROP TYPE "public"."enum_booking_requests_status";
  DROP TYPE "public"."enum_booking_requests_event_type";
  DROP TYPE "public"."enum_booking_requests_notification_status";
  DROP TYPE "public"."enum_concerts_event_status";
  DROP TYPE "public"."enum_concerts_status";
  DROP TYPE "public"."enum__concerts_v_version_event_status";
  DROP TYPE "public"."enum__concerts_v_version_status";
  DROP TYPE "public"."enum_venues_region";
  DROP TYPE "public"."enum_venues_status";
  DROP TYPE "public"."enum__venues_v_version_region";
  DROP TYPE "public"."enum__venues_v_version_status";
  DROP TYPE "public"."enum_products_artwork";
  DROP TYPE "public"."enum_products_status";
  DROP TYPE "public"."enum__products_v_version_artwork";
  DROP TYPE "public"."enum__products_v_version_status";
  DROP TYPE "public"."enum_inventory_movements_reason";
  DROP TYPE "public"."enum_orders_status";
  DROP TYPE "public"."enum_orders_payment_status";
  DROP TYPE "public"."enum_orders_payment_method";
  DROP TYPE "public"."enum_orders_customer_zone";
  DROP TYPE "public"."enum_orders_notification_status";
  DROP TYPE "public"."enum_payments_method";
  DROP TYPE "public"."enum_payments_status";
  DROP TYPE "public"."enum_subscribers_status";
  DROP TYPE "public"."enum_analytics_events_type";
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  DROP TYPE "public"."enum_payload_jobs_log_state";
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  DROP TYPE "public"."enum_navigation_items_section";
  DROP TYPE "public"."enum__navigation_v_version_items_section";`)
}
