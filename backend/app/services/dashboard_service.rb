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

  def equity_curve(period = "today", start_date: nil, end_date: nil)
    start_time, end_time = resolve_period(period, start_date, end_date)
    closed = Trade.closed.where(closed_at: start_time..end_time)

    daily_pnl = {}
    closed.find_each do |trade|
      day = trade.closed_at.to_date.to_s
      daily_pnl[day] = (daily_pnl[day] || 0.0) + trade.pnl.to_f
    end

    days = (start_time.to_date..end_time.to_date).to_a
    cumulative = 0.0
    series = days.map do |date|
      day_str = date.to_s
      pnl = daily_pnl[day_str] || 0.0
      cumulative += pnl
      { date: day_str, cumulative_pnl: cumulative.round(2) }
    end

    { equity_curve: series, insights: equity_curve_insights(series, start_time, end_time) }
  end

  def by_symbol(period = "today", start_date: nil, end_date: nil)
    start_time, end_time = resolve_period(period, start_date, end_date)
    closed = Trade.closed_for_period(start_time, end_time)

    grouped = closed.group_by(&:ticker)
    by_symbol = grouped.map do |ticker, trades|
      total = trades.sum(&:pnl).to_f
      wins = trades.count { |t| t.pnl.to_f > 0 }
      win_rate = trades.count.positive? ? (wins.to_f / trades.count * 100).round(2) : 0.0
      {
        ticker: ticker,
        trade_count: trades.count,
        win_rate: win_rate,
        total_pnl: total.round(2),
        trades: trades.map { |t| TradeSerializer.new(t).as_json }
      }
    end

    { by_symbol: by_symbol, insights: by_symbol_insights(by_symbol) }
  end

  def close_all_pnl(period = "today", start_date: nil, end_date: nil)
    start_time, end_time = resolve_period(period, start_date, end_date)
    open_for_period = Trade.open.for_period(start_time, end_time)
    closed_pnl = Trade.closed_for_period(start_time, end_time).sum(:pnl).to_f

    tickers = open_for_period.map(&:ticker).uniq
    quotes = StockQuoteService.new.fetch_quotes(tickers)
    quote_map = quotes.index_by(&:symbol)

    total_unrealized = 0.0
    positions = []
    open_for_period.find_each do |trade|
      quote = quote_map[trade.ticker]
      current_price = quote&.price || trade.entry_price
      pnl = trade.unrealized_pnl(current_price: current_price).to_f
      total_unrealized += pnl
      positions << {
        ticker: trade.ticker,
        direction: trade.direction,
        quantity: trade.quantity,
        entry_price: trade.entry_price,
        current_price: current_price,
        unrealized_pnl: pnl.round(2)
      }
    end

    {
      closed_pnl: closed_pnl.round(2),
      total_unrealized_pnl: total_unrealized.round(2),
      total_pnl: (closed_pnl + total_unrealized).round(2),
      positions: positions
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

  def equity_curve_insights(series, start_time, end_time)
    insights = []
    return insights if series.empty?

    first = series.first[:cumulative_pnl]
    last = series.last[:cumulative_pnl]
    delta = (last - first).round(2)
    trend = delta >= 0 ? "up" : "down"
    insights << "Your P/L trended #{trend} #{delta >= 0 ? '+' : ''}#{delta} over this period."

    best = series.max_by { |d| d[:cumulative_pnl] - (series.index(d).zero? ? 0 : series[series.index(d) - 1][:cumulative_pnl]) }
    worst = series.min_by { |d| d[:cumulative_pnl] - (series.index(d).zero? ? 0 : series[series.index(d) - 1][:cumulative_pnl]) }
    insights << "Best day: #{best[:date]} (cumulative #{best[:cumulative_pnl] >= 0 ? '+' : ''}#{best[:cumulative_pnl]})." if best
    insights << "Worst day: #{worst[:date]} (cumulative #{worst[:cumulative_pnl] >= 0 ? '+' : ''}#{worst[:cumulative_pnl]})." if worst

    goals = Goal.active
    if goals.any?
      progress = GoalProgress.new(goals.first, Trade.closed_for_period(start_time, end_time).sum(:pnl).to_f, @now)
      insights << "Goal (#{goals.first.period_type}): #{progress.signal}."
    end

    insights
  end

  def by_symbol_insights(by_symbol)
    insights = []
    return insights if by_symbol.empty?

    top = by_symbol.max_by { |s| s[:total_pnl] }
    bottom = by_symbol.min_by { |s| s[:total_pnl] }
    insights << "Top performer: #{top[:ticker]} (#{top[:total_pnl] >= 0 ? '+' : ''}#{top[:total_pnl]})." if top
    insights << "Bottom performer: #{bottom[:ticker]} (#{bottom[:total_pnl] >= 0 ? '+' : ''}#{bottom[:total_pnl]})." if bottom
    insights
  end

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
