class Trade < ApplicationRecord
  DIRECTIONS = %w[buy sell].freeze

  validates :ticker, presence: true
  validates :direction, presence: true, inclusion: { in: DIRECTIONS }
  validates :quantity, numericality: { greater_than: 0 }
  validates :entry_price, numericality: { greater_than: 0 }
  validates :exit_price, numericality: { greater_than: 0 }, allow_nil: true
  validates :fees, numericality: { greater_than_or_equal_to: 0 }
  validates :opened_at, presence: true
  validates :broker, presence: true

  scope :open, -> { where(closed_at: nil) }
  scope :closed, -> { where.not(closed_at: nil) }
  scope :for_period, ->(start_time, end_time) { where(opened_at: start_time..end_time) }
  scope :closed_for_period, ->(start_time, end_time) { closed.where(closed_at: start_time..end_time) }

  before_save :compute_pnl, if: :closed?

  def closed?
    closed_at.present?
  end

  def unrealized_pnl(current_price: nil)
    price = current_price || exit_price
    return nil unless price
    multiplier = direction == "sell" ? -1 : 1
    ((price - entry_price) * quantity * multiplier) - fees
  end

  def unrealized_pnl_percent(current_price: nil)
    price = current_price || exit_price
    return nil unless price && entry_price&.positive?
    multiplier = direction == "sell" ? -1 : 1
    (((price - entry_price) * multiplier) / entry_price) * 100
  end

  private

  def compute_pnl
    return unless exit_price

    multiplier = direction == "sell" ? -1 : 1
    self.pnl = ((exit_price - entry_price) * quantity * multiplier) - fees
  end
end
