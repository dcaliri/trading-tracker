class Api::V1::OpenPositionsController < Api::V1::BaseController
  def index
    trades = Trade.open.order(opened_at: :desc)
    tickers = trades.map(&:ticker).uniq

    quotes = StockQuoteService.new.fetch_quotes(tickers)
    quote_map = quotes.index_by(&:symbol)

    positions = []

    trades.each do |trade|
      quote = quote_map[trade.ticker]
      current_price = quote&.price || trade.entry_price
      pnl = trade.unrealized_pnl(current_price: current_price)
      pnl_percent = trade.unrealized_pnl_percent(current_price: current_price)

      positions << {
        trade: TradeSerializer.new(trade).as_json,
        quote: quote&.to_h,
        current_price: current_price,
        unrealized_pnl: pnl,
        unrealized_pnl_percent: pnl_percent,
        recommendation: recommendation_for(trade, quote, pnl_percent)
      }
    end

    total = positions.sum { |p| p[:unrealized_pnl] || 0 }

    render json: {
      positions: positions,
      total_unrealized_pnl: total,
      position_count: positions.size
    }
  end

  private

  def recommendation_for(trade, quote, pnl_percent)
    change = [quote&.change_percent, pnl_percent].compact.first
    direction = trade.direction

    profit_threshold = 15.0
    loss_threshold = -10.0

    if direction == "buy"
      if pnl_percent && pnl_percent >= profit_threshold
        "take_profit"
      elsif pnl_percent && pnl_percent <= loss_threshold
        "stop_loss"
      elsif change && change >= 5.0
        "review"
      elsif change && change <= -5.0
        "review"
      else
        "hold"
      end
    else
      if pnl_percent && pnl_percent >= profit_threshold
        "take_profit"
      elsif pnl_percent && pnl_percent <= loss_threshold
        "stop_loss"
      elsif change && change <= -5.0
        "review"
      elsif change && change >= 5.0
        "review"
      else
        "hold"
      end
    end
  end
end
