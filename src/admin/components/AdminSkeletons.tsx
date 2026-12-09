type SkeletonProps = { className?: string };

export function AdminSkeleton({ className = "" }: SkeletonProps) {
  return <span className={"admin-skeleton " + className} aria-hidden="true"/>;
}

export function AdminEnquiriesSkeleton({ rows = 15 }: { rows?: number }) {
  return <section className="admin-enquiry-results admin-enquiries-skeleton" aria-label="تحميل الاستفسارات" aria-busy="true">
    <div className="admin-enquiry-table">
      <div className="admin-enquiry-table-head" aria-hidden="true">
        <span>العميل والطلب</span><span>الخدمة والموقع</span><span>بيانات التواصل</span><span>الحالة</span><span>تاريخ الاستلام</span>
      </div>
      <div className="admin-enquiry-rows admin-enquiry-skeleton-rows" aria-hidden="true">
        {Array.from({ length: rows }, (_, index) => <div className="admin-enquiry-row admin-enquiry-skeleton-row" key={index}>
          <span className="admin-enquiry-row-client">
            <span className="admin-enquiry-row-avatar"><AdminSkeleton className="admin-skeleton--avatar"/></span>
            <span className="admin-enquiry-row-client-copy">
              <strong><AdminSkeleton className="admin-skeleton--line admin-skeleton--medium"/></strong>
              <small><AdminSkeleton className="admin-skeleton--line admin-skeleton--short"/></small>
              <span className="admin-enquiry-row-excerpt"><AdminSkeleton className="admin-skeleton--line admin-skeleton--wide"/></span>
            </span>
          </span>
          <span className="admin-enquiry-row-service">
            <strong><AdminSkeleton className="admin-skeleton--line admin-skeleton--medium"/></strong>
            <small><AdminSkeleton className="admin-skeleton--line admin-skeleton--short"/></small>
          </span>
          <span className="admin-enquiry-row-contact">
            <strong><AdminSkeleton className="admin-skeleton--line admin-skeleton--medium"/></strong>
            <small><AdminSkeleton className="admin-skeleton--line admin-skeleton--short"/></small>
          </span>
          <span className="admin-enquiry-row-state">
            <AdminSkeleton className="admin-skeleton--pill"/>
            <AdminSkeleton className="admin-skeleton--line admin-skeleton--short"/>
          </span>
          <span className="admin-enquiry-row-date">
            <AdminSkeleton className="admin-skeleton--line admin-skeleton--short"/>
            <AdminSkeleton className="admin-skeleton--line admin-skeleton--tiny"/>
          </span>
        </div>)}
      </div>
    </div>
    <div className="admin-enquiry-pagination admin-enquiry-skeleton-pagination" aria-hidden="true">
      <AdminSkeleton className="admin-skeleton--line admin-skeleton--wide"/>
      <div><AdminSkeleton className="admin-skeleton--page-button"/><AdminSkeleton className="admin-skeleton--page-button"/><AdminSkeleton className="admin-skeleton--page-button"/></div>
    </div>
  </section>;
}

export function AdminOverviewRecentSkeleton({ rows = 6 }: { rows?: number }) {
  return <div className="admin-recent-list admin-overview-recent-skeleton" aria-hidden="true">
    {Array.from({ length: rows }, (_, index) => <div className="admin-recent-row" key={index}>
      <span className="admin-recent-avatar"><AdminSkeleton className="admin-skeleton--avatar"/></span>
      <span className="admin-recent-copy">
        <strong><AdminSkeleton className="admin-skeleton--line admin-skeleton--medium"/></strong>
        <small><AdminSkeleton className="admin-skeleton--line admin-skeleton--short"/></small>
      </span>
      <AdminSkeleton className="admin-skeleton--pill"/>
      <AdminSkeleton className="admin-skeleton--line admin-skeleton--tiny"/>
    </div>)}
  </div>;
}

export function AdminOverviewActivitySkeleton({ rows = 7 }: { rows?: number }) {
  return <div className="admin-activity-list admin-overview-activity-skeleton" aria-hidden="true">
    {Array.from({ length: rows }, (_, index) => <div className="admin-activity-row" key={index}>
      <i/>
      <span><strong><AdminSkeleton className="admin-skeleton--line admin-skeleton--wide"/></strong>
        <small><AdminSkeleton className="admin-skeleton--line admin-skeleton--short"/></small></span>
      <AdminSkeleton className="admin-skeleton--line admin-skeleton--tiny"/>
    </div>)}
  </div>;
}

export function AdminContentGridSkeleton({ cards = 6 }: { cards?: number }) {
  return <div className="admin-content-grid admin-content-skeleton-grid" aria-label="تحميل المحتوى" aria-busy="true">
    {Array.from({ length: cards }, (_, index) => <article className="admin-content-card admin-content-skeleton-card" key={index} aria-hidden="true">
      <div className="admin-content-card-image"><AdminSkeleton className="admin-skeleton--fill"/></div>
      <div className="admin-content-card-body">
        <div className="admin-content-card-meta"><AdminSkeleton className="admin-skeleton--line admin-skeleton--short"/><AdminSkeleton className="admin-skeleton--line admin-skeleton--tiny"/></div>
        <AdminSkeleton className="admin-skeleton--line admin-skeleton--wide admin-content-skeleton-title"/>
        <AdminSkeleton className="admin-skeleton--line admin-skeleton--medium"/>
        <div className="admin-content-card-tags"><AdminSkeleton className="admin-skeleton--tag"/><AdminSkeleton className="admin-skeleton--tag"/></div>
        <div className="admin-content-card-footer"><small><AdminSkeleton className="admin-skeleton--line admin-skeleton--short"/></small>
          <div><AdminSkeleton className="admin-skeleton--action"/><AdminSkeleton className="admin-skeleton--action"/></div>
        </div>
      </div>
    </article>)}
  </div>;
}

export function AdminMediaGridSkeleton({ cards = 8 }: { cards?: number }) {
  return <div className="admin-media-grid admin-media-skeleton-grid" aria-label="تحميل مكتبة الوسائط" aria-busy="true">
    {Array.from({ length: cards }, (_, index) => <article className="admin-media-card admin-media-skeleton-card" key={index} aria-hidden="true">
      <div className="admin-media-image"><AdminSkeleton className="admin-skeleton--fill"/></div>
      <div className="admin-media-card-body">
        <div className="admin-media-card-top"><AdminSkeleton className="admin-skeleton--line admin-skeleton--short"/><AdminSkeleton className="admin-skeleton--line admin-skeleton--tiny"/></div>
        <AdminSkeleton className="admin-skeleton--line admin-skeleton--wide admin-media-skeleton-title"/>
        <AdminSkeleton className="admin-skeleton--line admin-skeleton--medium admin-media-skeleton-description"/>
        <div className="admin-media-card-actions">
          <AdminSkeleton className="admin-skeleton--action admin-skeleton--action-primary"/>
          <AdminSkeleton className="admin-skeleton--action"/>
          <AdminSkeleton className="admin-skeleton--action"/>
        </div>
      </div>
    </article>)}
  </div>;
}
