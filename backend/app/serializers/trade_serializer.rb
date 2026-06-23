class TradeSerializer
  attr_reader :trade

  def initialize(trade)
    @trade = trade
  end

  def as_json
    {
      id: trade.id,
      ticker: trade.ticker,
      direction: trade.direction,
      quantity: trade.quantity.to_s,
      entry_price: trade.entry_price.to_s,
      exit_price: trade.exit_price&.to_s,
      fees: trade.fees.to_s,
      pnl: trade.pnl&.to_s,
      opened_at: trade.opened_at&.iso8601,
      closed_at: trade.closed_at&.iso8601,
      notes: trade.notes,
      broker: trade.broker,
      external_id: trade.external_id,
      created_at: trade.created_at&.iso8601,
      updated_at: trade.updated_at&.iso8601
    }
  end
end
