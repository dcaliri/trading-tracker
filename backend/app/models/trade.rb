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

  before_save :compute_pnl, if: :closed?

  def closed?
    closed_at.present?
  end

  def unrealized_pnl
    return nil unless exit_price
    ((exit_price - entry_price) * quantity) - fees
  end

  private

  def compute_pnl
    return unless exit_price

    self.pnl = ((exit_price - entry_price) * quantity) - fees
  end
end
