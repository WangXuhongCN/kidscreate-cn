import random
import turtle


STAR_COUNT = 35


def draw_star(x, y, size):
    turtle.penup()
    turtle.goto(x, y)
    turtle.dot(size, "#fff3b0")


def draw_constellation(points):
    turtle.pencolor("#8ecae6")
    turtle.pensize(2)
    turtle.penup()
    turtle.goto(points[0])
    turtle.pendown()

    for x, y in points[1:]:
        turtle.goto(x, y)

    turtle.penup()
    for x, y in points:
        turtle.goto(x, y)
        turtle.dot(9, "#ffffff")


def main():
    turtle.setup(width=720, height=480)
    turtle.title("夜空星座")
    turtle.bgcolor("#101d42")
    turtle.speed(0)
    turtle.hideturtle()
    random.seed(7)

    for _ in range(STAR_COUNT):
        x = random.randint(-320, 320)
        y = random.randint(-200, 200)
        size = random.randint(2, 5)
        draw_star(x, y, size)

    constellation = [
        (-180, 80),
        (-80, 140),
        (10, 70),
        (100, 120),
        (180, 30),
    ]
    draw_constellation(constellation)
    turtle.done()


if __name__ == "__main__":
    main()
