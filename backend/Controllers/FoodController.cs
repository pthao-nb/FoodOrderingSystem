
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using backend.DTOs.Food;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class FoodController : ControllerBase
    {
        private readonly IFoodService _foodService;

        public FoodController(IFoodService foodService)
        {
            _foodService = foodService;
        }

        // GET: api/Food/suggestions?keyword=ga&categoryId=4
        [HttpGet("suggestions")]
        public async Task<ActionResult<List<FoodDto>>> GetSuggestions(
            [FromQuery, StringLength(150)] string keyword = "",
            [FromQuery] int? categoryId = null)
            => Ok(await _foodService.GetSuggestionsAsync(keyword, categoryId));

        // GET: api/Food/menu
        [HttpGet("menu")]
        public async Task<ActionResult<MenuResult>> GetMenu(
            [FromQuery] MenuQuery query)
            => Ok(await _foodService.GetMenuAsync(query));

        // GET: api/Food/deals
        [HttpGet("deals")]
        public async Task<ActionResult<List<FoodDto>>> GetDeals()
        {
            var deals = await _foodService.GetDealsAsync();

            return Ok(deals);
        }

        // GET: api/Food
        [HttpGet]
        public async Task<ActionResult<List<FoodDto>>> GetAllFoods()
        {
            var foods = await _foodService.GetAllFoodsAsync();

            return Ok(foods);
        }

        // GET: api/Food/1
        [HttpGet("{id:int}")]
        public async Task<ActionResult<FoodDto>> GetFoodById(int id)
        {
            var food = await _foodService.GetFoodByIdAsync(id);

            if (food == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy món ăn."
                });
            }

            return Ok(food);
        }

        // GET: api/Food/1/comments
        [HttpGet("{id:int}/comments")]
        public async Task<ActionResult<List<FoodCommentDto>>> GetComments(int id)
        {
            var comments = await _foodService.GetCommentsByFoodIdAsync(id);
            if (comments == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy món ăn."
                });
            }

            return Ok(comments);
        }

        // POST: api/Food/1/comments
        [Authorize]
        [HttpPost("{id:int}/comments")]
        public async Task<ActionResult<FoodCommentDto>> AddComment(
            int id,
            [FromBody] CreateFoodCommentDto dto)
        {
            var uidClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(uidClaim, out var userId))
            {
                return Unauthorized(new
                {
                    message = "Phiên đăng nhập không hợp lệ."
                });
            }

            var result = await _foodService.AddCommentAsync(id, userId, dto.Content);
            if (result.Comment == null)
            {
                return result.NotFound
                    ? NotFound(new { message = result.Error })
                    : BadRequest(new { message = result.Error });
            }

            return Created($"/api/Food/{id}/comments", result.Comment);
        }
    }
}
