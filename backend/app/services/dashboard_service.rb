class DashboardService
  def initialize
    @now = Time.current
  end

  def pnls(period = "today")
    trades = Trade.for_period(period_start(period), @now)
    closed = trades.closed
    open_trades = trades.open

    {
      period: period,
      total_pnl: closed.sum(:pnl).to_f,
      trade_count: trades.count,
      win_rate: closed.count > 0 ? (closed.where("pnl > 0").count.to_f / closed.count * 100).round(2) : 0.0,
      open_positions: open_trades.count,
      goals: Goal.active.map { |g| GoalProgress.new(g, closed.sum(:pnl).to_f, @now).as_json }
    }
  end

  private

  def period_start(period, time = @now)
    case period
    when "today"
      time.beginning_of_day
    when "week"
      time.beginning_of_week
    when "month"
      time.beginning_of_month
    else
      time.beginning_of_day
    end
  end
end
