require "json"
require "net/http"
require "uri"

class StockQuoteService
  class Quote
    attr_reader :symbol, :price, :change, :change_percent, :previous_close, :open, :high, :low, :volume, :timestamp

    def initialize(symbol:, price: nil, change: nil, change_percent: nil, previous_close: nil, open: nil, high: nil, low: nil, volume: nil, timestamp: nil)
      @symbol = symbol
      @price = price
      @change = change
      @change_percent = change_percent
      @previous_close = previous_close
      @open = open
      @high = high
      @low = low
      @volume = volume
      @timestamp = timestamp
    end

    def to_h
      {
        symbol: symbol,
        price: price,
        change: change,
        change_percent: change_percent,
        previous_close: previous_close,
        open: open,
        high: high,
        low: low,
        volume: volume,
        timestamp: timestamp
      }
    end
  end

  class NoOpProvider
    def name
      "noop"
    end

    def fetch_quotes(symbols)
      symbols.map { |s| Quote.new(symbol: s) }
    end
  end

  class FinnhubProvider
    def name
      "finnhub"
    end

    def initialize(api_key:)
      @api_key = api_key
    end

    def fetch_quotes(symbols)
      results = []
      symbols.each do |symbol|
        response = StockQuoteService.http_get("https://finnhub.io/api/v1/quote", { symbol: symbol, token: @api_key })

        if response[:success]
          data = response[:body]
          results << Quote.new(
            symbol: symbol,
            price: data.dig("c"),
            change: data.dig("d"),
            change_percent: data.dig("dp"),
            previous_close: data.dig("pc"),
            open: data.dig("o"),
            high: data.dig("h"),
            low: data.dig("l"),
            volume: nil,
            timestamp: data.dig("t") ? Time.at(data["t"].to_i).iso8601 : nil
          )
        else
          results << Quote.new(symbol: symbol)
        end
      rescue StandardError
        results << Quote.new(symbol: symbol)
      end
      results
    end
  end

  class AlphaVantageProvider
    def name
      "alpha_vantage"
    end

    def initialize(api_key:)
      @api_key = api_key
    end

    def fetch_quotes(symbols)
      results = []
      symbols.each do |symbol|
        response = StockQuoteService.http_get("https://www.alphavantage.co/query", { function: "GLOBAL_QUOTE", symbol: symbol, apikey: @api_key })

        if response[:success]
          data = response[:body]
          quote = data["Global Quote"]
          if quote
            results << Quote.new(
              symbol: symbol,
              price: quote.dig("05. price"),
              change: quote.dig("09. change"),
              change_percent: quote.dig("10. change percent")&.gsub("%", ""),
              previous_close: quote.dig("08. previous close"),
              open: quote.dig("02. open"),
              high: quote.dig("03. high"),
              low: quote.dig("04. low"),
              volume: quote.dig("06. volume"),
              timestamp: quote.dig("07. latest trading day")
            )
          else
            results << Quote.new(symbol: symbol)
          end
        else
          results << Quote.new(symbol: symbol)
        end
      rescue StandardError
        results << Quote.new(symbol: symbol)
      end
      results
    end
  end

  class TwelveDataProvider
    def name
      "twelve_data"
    end

    def initialize(api_key:)
      @api_key = api_key
    end

    def fetch_quotes(symbols)
      results = []
      symbols.each do |symbol|
        response = StockQuoteService.http_get("https://api.twelvedata.com/quote", { symbol: symbol, apikey: @api_key })

        if response[:success]
          data = response[:body]
          results << Quote.new(
            symbol: symbol,
            price: data.dig("close"),
            change: data.dig("change"),
            change_percent: data.dig("percent_change"),
            previous_close: data.dig("previous_close"),
            open: data.dig("open"),
            high: data.dig("high"),
            low: data.dig("low"),
            volume: data.dig("volume"),
            timestamp: data.dig("datetime")
          )
        else
          results << Quote.new(symbol: symbol)
        end
      rescue StandardError
        results << Quote.new(symbol: symbol)
      end
      results
    end
  end

  def initialize
    @providers = []
    api_key = ENV["FINNHUB_API_KEY"]
    @providers << FinnhubProvider.new(api_key: api_key) if api_key.present?

    api_key = ENV["ALPHA_VANTAGE_API_KEY"]
    @providers << AlphaVantageProvider.new(api_key: api_key) if api_key.present?

    api_key = ENV["TWELVE_DATA_API_KEY"]
    @providers << TwelveDataProvider.new(api_key: api_key) if api_key.present?

    @providers << NoOpProvider.new if @providers.empty?
  end

  def fetch_quotes(symbols)
    unique_symbols = symbols.uniq
    return [] if unique_symbols.empty?

    last_error = nil
    @providers.each do |provider|
      begin
        quotes = provider.fetch_quotes(unique_symbols)
        Rails.logger.info("StockQuoteService: provider=#{provider.name} returned #{quotes.length} quotes, first price=#{quotes.first&.price.inspect}")
        if quotes.any? { |q| q.price.present? }
          Rails.logger.info("StockQuoteService: used provider=#{provider.name} for symbols=#{unique_symbols.join(',')}")
          return quotes
        end
      rescue StandardError => e
        last_error = e
        Rails.logger.warn("StockQuoteService: provider=#{provider.name} failed with error=#{e.class}: #{e.message}")
        next
      end
    end

    Rails.logger.warn("StockQuoteService: all providers returned empty quotes. last_error=#{last_error&.class}: #{last_error&.message}")
    unique_symbols.map { |symbol| Quote.new(symbol: symbol) }
  end

  class << self
    def http_get(url, params)
      uri = URI(url)
      uri.query = URI.encode_www_form(params)
      http = Net::HTTP.new(uri.host, uri.port)
      http.use_ssl = true
      http.read_timeout = 5
      http.open_timeout = 5

      request = Net::HTTP::Get.new(uri)
      response = http.request(request)

      {
        success: response.is_a?(Net::HTTPSuccess),
        body: JSON.parse(response.body),
        status: response.code.to_i
      }
    rescue JSON::ParserError => e
      Rails.logger.warn("StockQuoteService: failed to parse response from #{url}: #{e.message}")
      { success: false, body: {}, status: 0 }
    rescue StandardError => e
      Rails.logger.warn("StockQuoteService: HTTP error for #{url}: #{e.class}: #{e.message}")
      { success: false, body: {}, status: 0 }
    end
  end
end
