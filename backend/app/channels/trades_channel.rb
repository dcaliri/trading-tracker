class TradesChannel < ApplicationCable::Channel
  def subscribed
    stream_from "trades"
    transmit({ event: "subscribed", trades: Trade.all.order(opened_at: :desc).map { |t| TradeSerializer.new(t).as_json } })
  end
end
