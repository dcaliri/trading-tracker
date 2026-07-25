class Api::V1::TradesController < Api::V1::BaseController
  before_action :set_trade, only: %i[show update destroy close]

  def index
    trades = Trade.all.order(opened_at: :desc)
    render json: trades.map { |t| TradeSerializer.new(t).as_json }
  end

  def show
    render json: TradeSerializer.new(@trade).as_json
  end

  def create
    trade = Trade.new(trade_params)

    if trade.save
      ActionCable.server.broadcast "trades", TradeSerializer.new(trade).as_json.merge(event: "created")
      render json: TradeSerializer.new(trade).as_json, status: :created
    else
      render json: { errors: trade.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def update
    if @trade.update(trade_params)
      ActionCable.server.broadcast "trades", TradeSerializer.new(@trade).as_json.merge(event: "updated")
      render json: TradeSerializer.new(@trade).as_json
    else
      render json: { errors: @trade.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def destroy
    @trade.destroy
    ActionCable.server.broadcast "trades", { id: @trade.id, event: "deleted" }
    head :no_content
  end

  def close
    if @trade.update(closed_at: Time.current, exit_price: close_params[:exit_price], fees: close_params[:fees])
      ActionCable.server.broadcast "trades", TradeSerializer.new(@trade).as_json.merge(event: "closed")
      ActionCable.server.broadcast "dashboard", DashboardService.new.pnls
      render json: TradeSerializer.new(@trade).as_json
    else
      render json: { errors: @trade.errors.full_messages }, status: :unprocessable_entity
    end
  end

  private

  def set_trade
    @trade = Trade.find(params[:id])
  end

  def trade_params
    params.require(:trade).permit(:ticker, :direction, :quantity, :entry_price, :opened_at, :notes, :broker, :external_id)
  end

  def close_params
    params.require(:trade).permit(:exit_price, :fees)
  end
end
