# AngCut analytics: GA4 and Looker Studio setup

How to see each success metric from PRD section 12. The events and parameters are listed in PRD section 8 and in the
hub's `docs/analytics.md`. The steps below are clicks in GTM, GA4, Looker Studio and Search Console, so the owner
has to do them. Nothing in the code needs to change for them.

## 1. One-time setup

1. **GTM** (container used by video.angyza.com): add a data layer variable for each new parameter (`metric`,
   `metric_value`, `rating`, `device`, `speed_ratio`, `first`) and map them in the existing `^video_` GA4 Event tag.
   Publish, then open video.angyza.com with Tag Assistant and check that `video_editor_ready` and `video_web_vital`
   come through.
2. **GA4 → Admin → Custom definitions**:
   - Custom dimensions (event scope): `metric`, `rating`, `device`, `page`, `first`, `resolution`, `format`,
     `engine`, `reason`, `tool`, `status` (skip any that already exist).
   - Custom metrics (event scope): `metric_value` (unit: milliseconds) and `speed_ratio` (unit: standard).
   - Key event: `video_export_completed` (already one).
3. **GA4 → Admin → BigQuery links**: link the property to a BigQuery project (free tier is enough). GA4's own
   reports can't show percentiles; BigQuery can. Data starts the day after linking.
4. **Search Console**: the property for video.angyza.com with `https://video.angyza.com/sitemap.xml` submitted.

## 2. The metrics

| PRD 12 metric | Target | Where to read it |
| --- | --- | --- |
| Editor opens that import at least 1 file | 60%+ | Events `video_media_imported` with `first = true` ÷ `video_editor_opened` |
| Imports that end with a completed export | 35%+ | `video_export_completed` with `first = true` ÷ `video_media_imported` with `first = true` |
| Export failure rate | under 3% | `video_export_failed` ÷ `video_export_started` |
| Landing pages indexed | 100% of the sitemap | Search Console → Indexing → Pages, filtered by the sitemap |
| Core Web Vitals on landing pages | "Good" | `video_web_vital` by `metric` and `page`: share of `rating = good`; P75 in BigQuery |
| Editor time to interactive (P75, desktop) | under 2.5 s | `video_editor_ready`, `device = desktop`, P75 of `metric_value` in BigQuery |
| 1080p export speed (P50, desktop Chrome) | at least 1x real time | `video_export_completed`, `resolution = 1080`, `device = desktop`, browser Chrome, P50 of `speed_ratio` |

`first` is set once per page load, so one person who imports ten files in one visit counts once. Opening the editor
in two tabs counts as two opens.

### Ratios in Looker Studio

Make a Looker Studio report on the GA4 property. For each ratio, add a scorecard with a calculated field, for example
for "opens that import":

```
SUM(CASE WHEN Event name = "video_media_imported" AND first = "true" THEN Event count ELSE 0 END)
/
SUM(CASE WHEN Event name = "video_editor_opened" THEN Event count ELSE 0 END)
```

Do the same for the import → export ratio and the export failure rate, and add a time series of each by week.

### Percentiles in BigQuery

Replace `PROJECT.analytics_XXXX` with the dataset GA4 created.

```sql
-- Editor time to interactive, P75 by device, last 28 days (target: desktop under 2500 ms)
SELECT
  (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'device') AS device,
  APPROX_QUANTILES((SELECT COALESCE(value.int_value, value.double_value) FROM UNNEST(event_params) WHERE key = 'metric_value'), 100)[OFFSET(75)] AS p75_ms,
  COUNT(*) AS opens
FROM `PROJECT.analytics_XXXX.events_*`
WHERE event_name = 'video_editor_ready'
  AND _TABLE_SUFFIX >= FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 28 DAY))
GROUP BY device;

-- Core Web Vitals, P75 per metric and page type (good: LCP <= 2500, INP <= 200, CLS <= 100 as x1000)
SELECT
  (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'metric') AS metric,
  (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'page') AS page,
  APPROX_QUANTILES((SELECT COALESCE(value.int_value, value.double_value) FROM UNNEST(event_params) WHERE key = 'metric_value'), 100)[OFFSET(75)] AS p75,
  COUNT(*) AS samples
FROM `PROJECT.analytics_XXXX.events_*`
WHERE event_name = 'video_web_vital'
  AND _TABLE_SUFFIX >= FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 28 DAY))
GROUP BY metric, page
ORDER BY metric, page;

-- 1080p export speed, P50, desktop Chrome (target: 1.0 or more)
SELECT
  APPROX_QUANTILES((SELECT COALESCE(value.double_value, value.int_value) FROM UNNEST(event_params) WHERE key = 'speed_ratio'), 100)[OFFSET(50)] AS p50_speed,
  COUNT(*) AS exports
FROM `PROJECT.analytics_XXXX.events_*`
WHERE event_name = 'video_export_completed'
  AND (SELECT COALESCE(value.int_value, value.double_value) FROM UNNEST(event_params) WHERE key = 'resolution') = 1080
  AND (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'device') = 'desktop'
  AND device.web_info.browser = 'Chrome'
  AND _TABLE_SUFFIX >= FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE(), INTERVAL 28 DAY));
```

## 3. Things to know

- Consent: in the EEA, UK and Switzerland GTM loads only after "Accept", so these numbers come from people who
  accepted. The ratios still hold; absolute counts are lower.
- Vercel Speed Insights also reports Core Web Vitals for every visitor, with no consent needed. Use it to cross-check
  the GA4 numbers.
- Search Console's Core Web Vitals report (field data from Chrome users) is what Google uses for ranking. It needs
  enough traffic before it shows anything.
- No event carries file names, text, URLs or project names. `page` is a page type, never a path.
