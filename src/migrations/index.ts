import * as migration_20261205_124241_initial from './20261205_124241_initial';
import * as migration_20261205_130140_article_extras from './20261205_130140_article_extras';
import * as migration_20261206_171615_publive_parity from './20261206_171615_publive_parity';
import * as migration_20261206_174311_seo_hardening from './20261206_174311_seo_hardening';
import * as migration_20261206_193157_media_object_key from './20261206_193157_media_object_key';
import * as migration_20261206_202701_two_roles from './20261206_202701_two_roles';
import * as migration_20261209_062722_writer_role_back from './20261209_062722_writer_role_back';
import * as migration_20261209_090756_tags_push_default_author from './20261209_090756_tags_push_default_author';
import * as migration_20261209_094531_review_trash_activity_team from './20261209_094531_review_trash_activity_team';
import * as migration_20261209_100203_banners_publive from './20261209_100203_banners_publive';
import * as migration_20261215_091454_autosave_versions from './20261215_091454_autosave_versions';
import * as migration_20261215_103503_breaking_image_setting from './20261215_103503_breaking_image_setting';
import * as migration_20261215_195230_tags_description_history from './20261215_195230_tags_description_history';
import * as migration_20261216_091236_categories_show_in_menu from './20261216_091236_categories_show_in_menu';
import * as migration_20261223_075427_tag_topic_slug from './20261223_075427_tag_topic_slug';
import * as migration_20261223_181528_seo_audit_fb_app_id from './20261223_181528_seo_audit_fb_app_id';
import * as migration_20261225_185250_news_flashes from './20261225_185250_news_flashes';
import * as migration_20261225_190301_tagline_spelling from './20261225_190301_tagline_spelling';
import * as migration_20261226_062102_category_names from './20261226_062102_category_names';
import * as migration_20261227_062222_user_bio from './20261227_062222_user_bio';
import * as migration_20261230_104050_any_size_banners from './20261230_104050_any_size_banners';
import * as migration_20261231_100244_banner_history from './20261231_100244_banner_history';

export const migrations = [
  {
    up: migration_20261205_124241_initial.up,
    down: migration_20261205_124241_initial.down,
    name: '20261205_124241_initial',
  },
  {
    up: migration_20261205_130140_article_extras.up,
    down: migration_20261205_130140_article_extras.down,
    name: '20261205_130140_article_extras',
  },
  {
    up: migration_20261206_171615_publive_parity.up,
    down: migration_20261206_171615_publive_parity.down,
    name: '20261206_171615_publive_parity',
  },
  {
    up: migration_20261206_174311_seo_hardening.up,
    down: migration_20261206_174311_seo_hardening.down,
    name: '20261206_174311_seo_hardening',
  },
  {
    up: migration_20261206_193157_media_object_key.up,
    down: migration_20261206_193157_media_object_key.down,
    name: '20261206_193157_media_object_key',
  },
  {
    up: migration_20261206_202701_two_roles.up,
    down: migration_20261206_202701_two_roles.down,
    name: '20261206_202701_two_roles',
  },
  {
    up: migration_20261209_062722_writer_role_back.up,
    down: migration_20261209_062722_writer_role_back.down,
    name: '20261209_062722_writer_role_back',
  },
  {
    up: migration_20261209_090756_tags_push_default_author.up,
    down: migration_20261209_090756_tags_push_default_author.down,
    name: '20261209_090756_tags_push_default_author',
  },
  {
    up: migration_20261209_094531_review_trash_activity_team.up,
    down: migration_20261209_094531_review_trash_activity_team.down,
    name: '20261209_094531_review_trash_activity_team',
  },
  {
    up: migration_20261209_100203_banners_publive.up,
    down: migration_20261209_100203_banners_publive.down,
    name: '20261209_100203_banners_publive',
  },
  {
    up: migration_20261215_091454_autosave_versions.up,
    down: migration_20261215_091454_autosave_versions.down,
    name: '20261215_091454_autosave_versions',
  },
  {
    up: migration_20261215_103503_breaking_image_setting.up,
    down: migration_20261215_103503_breaking_image_setting.down,
    name: '20261215_103503_breaking_image_setting',
  },
  {
    up: migration_20261215_195230_tags_description_history.up,
    down: migration_20261215_195230_tags_description_history.down,
    name: '20261215_195230_tags_description_history',
  },
  {
    up: migration_20261216_091236_categories_show_in_menu.up,
    down: migration_20261216_091236_categories_show_in_menu.down,
    name: '20261216_091236_categories_show_in_menu',
  },
  {
    up: migration_20261223_075427_tag_topic_slug.up,
    down: migration_20261223_075427_tag_topic_slug.down,
    name: '20261223_075427_tag_topic_slug',
  },
  {
    up: migration_20261223_181528_seo_audit_fb_app_id.up,
    down: migration_20261223_181528_seo_audit_fb_app_id.down,
    name: '20261223_181528_seo_audit_fb_app_id',
  },
  {
    up: migration_20261225_185250_news_flashes.up,
    down: migration_20261225_185250_news_flashes.down,
    name: '20261225_185250_news_flashes',
  },
  {
    up: migration_20261225_190301_tagline_spelling.up,
    down: migration_20261225_190301_tagline_spelling.down,
    name: '20261225_190301_tagline_spelling',
  },
  {
    up: migration_20261226_062102_category_names.up,
    down: migration_20261226_062102_category_names.down,
    name: '20261226_062102_category_names',
  },
  {
    up: migration_20261227_062222_user_bio.up,
    down: migration_20261227_062222_user_bio.down,
    name: '20261227_062222_user_bio',
  },
  {
    up: migration_20261230_104050_any_size_banners.up,
    down: migration_20261230_104050_any_size_banners.down,
    name: '20261230_104050_any_size_banners',
  },
  {
    up: migration_20261231_100244_banner_history.up,
    down: migration_20261231_100244_banner_history.down,
    name: '20261231_100244_banner_history'
  },
];
