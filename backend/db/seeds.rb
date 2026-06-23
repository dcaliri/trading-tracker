# Sample trades for development
if Trade.count == 0
  Trade.create!(
    ticker: "AAPL",
    direction: "buy",
    quantity: 10,
    entry_price: 150.5,
    opened_at: Time.current
  )

  Trade.create!(
    ticker: "TSLA",
    direction: "sell",
    quantity: 5,
    entry_price: 200.0,
    exit_price: 210.0,
    fees: 1.5,
    opened_at: 1.hour.ago,
    closed_at: Time.current
  )
end

# Sample goals for development
if Goal.count == 0
  Goal.create!(
    period_type: "daily",
    target_pnl: 500,
    start_date: Date.current,
    end_date: Date.current.end_of_day
  )

  Goal.create!(
    period_type: "weekly",
    target_pnl: 2000,
    start_date: Date.current.beginning_of_week,
    end_date: Date.current.end_of_week
  )
end
