class QuotesChannel < ApplicationCable::Channel
  @broadcaster_running = false
  @broadcaster_mutex = Mutex.new

  def subscribed
    stream_from "quotes"
    transmit(snapshot)
    self.class.ensure_broadcaster
  end

  def self.ensure_broadcaster
    return if Rails.env.test?
    return if @broadcaster_running

    @broadcaster_mutex.synchronize do
      next if @broadcaster_running

      @broadcaster_running = true
      Thread.new do
        loop do
          begin
            broadcast_latest
          rescue => e
            Rails.logger.error("QuotesChannel broadcaster error: #{e.class}: #{e.message}")
          end
          sleep 10
        end
      end
    end
  end

  def self.broadcast_latest
    tickers = Trade.open.distinct.pluck(:ticker)
    return if tickers.empty?

    StockQuoteService.new.fetch_quotes(tickers).each do |quote|
      next unless quote.price

      ActionCable.server.broadcast("quotes", {
        symbol: quote.symbol,
        price: quote.price,
        change: quote.change,
        change_percent: quote.change_percent,
        timestamp: quote.timestamp || Time.current.iso8601
      })
    end
  end

  private

  def snapshot
    tickers = Trade.open.distinct.pluck(:ticker)
    return {} if tickers.empty?

    quotes = StockQuoteService.new.fetch_quotes(tickers)
    {
      event: "snapshot",
      quotes: quotes.map do |q|
        {
          symbol: q.symbol,
          price: q.price,
          change: q.change,
          change_percent: q.change_percent,
          timestamp: q.timestamp
        }
      end
    }
  end
end
