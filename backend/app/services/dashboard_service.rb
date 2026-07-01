class DashboardService
  def initialize(now = Time.current)
    @now = now
  end

  def pnls(period = "today", start_date: nil, end_date: nil)
    start_time, end_time = resolve_period(period, start_date, end_date)
    closed_for_period = Trade.closed_for_period(start_time, end_time)
    open_for_period = Trade.open.for_period(start_time, end_time)

    {
      period: period,
      start_date: start_time.to_date.to_s,
      end_date: end_time.to_date.to_s,
      total_pnl: closed_for_period.sum(:pnl).to_f,
      trade_count: closed_for_period.count + open_for_period.count,
      win_rate: closed_for_period.count > 0 ? (closed_for_period.where("pnl > 0").count.to_f / closed_for_period.count * 100).round(2) : 0.0,
      open_positions: open_for_period.count,
      closed_trades: closed_for_period.order(closed_at: :desc).map { |trade| TradeSerializer.new(trade).as_json },
      goals: Goal.active.map { |g| GoalProgress.new(g, closed_for_period.sum(:pnl).to_f, @now).as_json }
    }
  end

  def daily_breakdown(start_date: nil, end_date: nil)
    end_time = @now
    start_time = start_date ? Date.parse(start_date).beginning_of_day : end_time.beginning_of_month
    end_time = end_date ? Date.parse(end_date).end_of_day : end_time if end_date

    closed = Trade.closed.where(closed_at: start_time..end_time)
    days = (start_time.to_date..end_time.to_date).to_a

    daily = days.map do |date|
      day_start = date.beginning_of_day
      day_end = date.end_of_day
      trades_for_day = closed.where(closed_at: day_start..day_end)
      {
        date: date.to_s,
        pnl: trades_for_day.sum(:pnl).to_f,
        trade_count: trades_for_day.count,
        win_count: trades_for_day.where("pnl > 0").count
      }
    end

    { daily: daily }
  end

  private

  def resolve_period(period, start_date, end_date)
    if start_date && end_date
      [Date.parse(start_date).beginning_of_day, Date.parse(end_date).end_of_day]
    elsif period == "custom" && start_date
      [Date.parse(start_date).beginning_of_day, @now]
    else
      [period_start(period), @now]
    end
  end

  def period_start(period, time = @now)
    case period
    when "today"
      time.beginning_of_day
    when "week"
      time.beginning_of_week
    when "month"
      time.beginning_of_month
    when "30d"
      time - 30.days
    else
      time.beginning_of_day
    end
  end
end
