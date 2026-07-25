class Api::V1::StocksController < Api::V1::BaseController
  def quotes
    raw = Array(params[:symbols] || params[:symbol]).compact_blank
    symbols = raw.flat_map { |value| value.is_a?(String) ? value.split(',') : Array(value) }.map(&:upcase).uniq
    if symbols.empty?
      render json: { error: "symbols parameter is required" }, status: :bad_request
      return
    end

    quotes = StockQuoteService.new.fetch_quotes(symbols)
    render json: quotes.map(&:to_h)
  end
end
